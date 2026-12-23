// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import http from 'node:http'
import https from 'node:https'
import type { ProviderId } from '@shared/protocol'
import { ANTHROPIC_KEY_MISSING_TITLE, ANTHROPIC_KEY_OVERRIDDEN, ANTHROPIC_KEY_REFUSED_TITLE, ANTHROPIC_UNREACHABLE } from '@shared/sign-in-title'
import { PROVIDERS, parseProviderModel } from '@shared/providers'
import { anthropicErrorBody, openAiErrorMessage, openAiToAnthropicResponse } from './translate/response'
import { anthropicToOpenAiRequest } from './translate/request'
import { OpenAiToAnthropicStream } from './translate/stream'
import { estimateInputTokens } from './translate/tokens'
import type { AnthropicRequest } from './translate/wire'
import { answerHeaders, bearerOf, buffered, giveUpConnecting, Outage } from './proxy-http'
import { redactSecrets } from './keys'
import { newProxyToken } from './removed-key'
import { logger } from '../platform/logger'

const plog = logger('provider/proxy')

export interface ProxyDeps {
  getKey(provider: ProviderId, token: string): string | undefined
  upstream(provider: ProviderId): string
  secrets(): string[]
  onKeyAnswer(provider: ProviderId, key: string, accepted: boolean): void
}

interface SessionRoute {
  provider: ProviderId
  model: string
  small?: string | undefined
}

interface AnthropicForward {
  path: string
  body: AnthropicRequest
  model: string
  base: string
  key: string | undefined
  provider: ProviderId
}

const MESSAGES_PATH = '/v1/messages'
const COUNT_TOKENS_PATH = '/v1/messages/count_tokens'
const FORWARD_HEADERS = ['anthropic-version', 'anthropic-beta', 'accept']

export class ProviderProxy {
  private server: http.Server | null = null
  private port: number | null = null
  private routes = new Map<string, SessionRoute>()
  private tokenBySession = new Map<string, string>()
  private readonly outage = new Outage()

  public constructor(private deps: ProxyDeps) {}

  public get url(): string | null {
    return this.port ? `http://127.0.0.1:${this.port}` : null
  }

  public async start(): Promise<string> {
    if (this.url) return this.url
    this.server = http.createServer((req, res) => this.handle(req, res))
    await new Promise<void>((resolve, reject) => {
      this.server!.once('error', reject)
      this.server!.listen(0, '127.0.0.1', () => resolve())
    })
    const addr = this.server.address()
    this.port = typeof addr === 'object' && addr ? addr.port : null
    plog.info(`provider proxy listening on 127.0.0.1:${this.port}`)
    return this.url!
  }

  public stop(): void {
    this.server?.close()
    this.server = null
    this.port = null
    this.routes.clear()
    this.tokenBySession.clear()
  }

  public registerSession(sessionId: string, route: SessionRoute): string {
    let token = this.tokenBySession.get(sessionId)
    if (!token) {
      token = newProxyToken()
      this.tokenBySession.set(sessionId, token)
    }
    this.routes.set(token, route)
    return token
  }

  public releaseSession(sessionId: string): void {
    const token = this.tokenBySession.get(sessionId)
    if (!token) return
    this.tokenBySession.delete(sessionId)
    this.routes.delete(token)
  }

  private unreachable(res: http.ServerResponse, why: string): void {
    const outage = this.outage.seen(res)
    if (!outage) return
    this.log(`Anthropic can’t be reached: ${why}`)
    this.fail(res, 502, ANTHROPIC_UNREACHABLE, outage.lasting)
  }

  private log(line: string): void {
    plog.info(redactSecrets(line, this.deps.secrets()))
  }

  private fail(res: http.ServerResponse, status: number, message: string, final = status < 500): void {
    if (!res.headersSent) res.writeHead(status, { 'content-type': 'application/json', ...(final ? { 'x-should-retry': 'false' } : {}) })
    res.end(JSON.stringify(anthropicErrorBody(status, message)))
  }

  private handle(req: http.IncomingMessage, res: http.ServerResponse): void {
    const path = (req.url ?? '/').split('?')[0]
    if (path === '/' && (req.method === 'HEAD' || req.method === 'GET')) {
      res.writeHead(200).end()
      return
    }
    if (req.method !== 'POST' || (path !== MESSAGES_PATH && path !== COUNT_TOKENS_PATH)) {
      this.fail(res, 404, `Unsupported endpoint for the provider proxy: ${req.method} ${path}`)
      return
    }
    const route = this.routes.get(bearerOf(req))
    if (!route) {
      this.fail(res, 403, ANTHROPIC_KEY_OVERRIDDEN)
      return
    }
    const chunks: Buffer[] = []
    req.on('data', (c: Buffer) => chunks.push(c))
    req.on('end', () => {
      let body: AnthropicRequest
      try {
        body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as AnthropicRequest
      } catch {
        this.fail(res, 400, 'Request body is not valid JSON.')
        return
      }
      try {
        this.route(req, res, path, body, route)
      } catch (e) {
        this.fail(res, 500, `Provider proxy failure: ${e instanceof Error ? e.message : String(e)}`)
      }
    })
  }

  private route(
    req: http.IncomingMessage,
    res: http.ServerResponse,
    path: string,
    body: AnthropicRequest,
    session: SessionRoute
  ): void {
    const { provider } = session
    const parsed = parseProviderModel(body.model)
    if (parsed.provider && parsed.provider !== provider) {
      this.fail(res, 403, `This session runs on ${PROVIDERS[provider].label}, so it can’t use ${PROVIDERS[parsed.provider].label}.`)
      return
    }
    const def = PROVIDERS[provider]
    const bareModel = parsed.provider ? parsed.model : provider === 'claude' ? body.model : (session.small ?? session.model)
    const key = this.deps.getKey(provider, bearerOf(req))
    if (!key && def.keyRequired) {
      this.fail(res, 401, provider === 'claude' ? ANTHROPIC_KEY_MISSING_TITLE : `No API key stored for ${def.label}.`)
      return
    }
    const base = this.deps.upstream(provider)
    this.log(`route ${provider} ${path === COUNT_TOKENS_PATH ? 'count_tokens' : 'messages'} model=${bareModel}`)
    if (def.wire === 'anthropic') this.forwardAnthropic(req, res, { path, body, model: bareModel, base, key, provider })
    else this.forwardOpenAi(res, path, body, bareModel, base, key!, provider)
  }

  private forwardAnthropic(
    req: http.IncomingMessage,
    res: http.ServerResponse,
    { path, body, model, base, key, provider }: AnthropicForward
  ): void {
    const authHeader = PROVIDERS[provider].authHeader ?? 'both'
    const payload = JSON.stringify({ ...body, model })
    const headers: Record<string, string> = { 'content-type': 'application/json' }
    for (const h of FORWARD_HEADERS) {
      const v = req.headers[h]
      if (typeof v === 'string') headers[h] = v
    }
    if (key) {
      if (authHeader !== 'x-api-key') headers['authorization'] = `Bearer ${key}`
      if (authHeader !== 'bearer') headers['x-api-key'] = key
    }
    const isCount = path === COUNT_TOKENS_PATH
    const query = provider === 'claude' ? new URL(req.url!, 'http://loopback').search : ''
    const ureq = this.upstreamRequest(`${base}${path}${query}`, headers, (ures) => {
      const status = ures.statusCode ?? 502
      if (provider === 'claude') this.outage.over()
      if (key && (status === 401 || status < 300)) this.deps.onKeyAnswer(provider, key, status !== 401)
      ures.on('error', (e) => {
        if (res.headersSent) res.destroy(e)
        else this.fail(res, 502, `Upstream stream error: ${e.message}`)
        ureq.destroy()
      })
      if (provider === 'claude' && status === 401) {
        ures.resume()
        this.fail(res, 401, ANTHROPIC_KEY_REFUSED_TITLE)
        return
      }
      if (isCount && [404, 405, 501].includes(status)) {
        ures.resume()
        this.log(`count_tokens unsupported upstream (${status}) → local estimate`)
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ input_tokens: estimateInputTokens(body) }))
        return
      }
      res.writeHead(status, { 'content-type': 'application/json', ...answerHeaders(ures) })
      ures.pipe(res)
    })
    res.on('close', () => {
      if (!res.writableFinished) ureq.destroy()
    })
    ureq.on('error', (e) => (provider === 'claude' ? this.unreachable(res, e.message) : this.fail(res, 502, `Upstream unreachable: ${e.message}`)))
    ureq.end(payload)
  }

  private forwardOpenAi(
    res: http.ServerResponse,
    path: string,
    body: AnthropicRequest,
    bareModel: string,
    base: string,
    key: string,
    provider: ProviderId
  ): void {
    if (path === COUNT_TOKENS_PATH) {
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ input_tokens: estimateInputTokens(body) }))
      return
    }
    const openAiReq = anthropicToOpenAiRequest(body, {
      model: bareModel,
      maxTokensParam: provider === 'gemini' ? 'max_tokens' : 'max_completion_tokens'
    })
    const headers = { 'content-type': 'application/json', authorization: `Bearer ${key}` }
    const ureq = this.upstreamRequest(`${base}/chat/completions`, headers, (ures) => {
      const status = ures.statusCode ?? 502
      if (status < 200 || status >= 300) {
        buffered(ures).then((raw) => {
          this.log(`tier-b upstream error ${status}`)
          this.fail(res, status, openAiErrorMessage(raw))
        })
        return
      }
      if (body.stream) {
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
        const remit = new OpenAiToAnthropicStream(body.model, (frame) => res.write(frame))
        ures.setEncoding('utf8')
        ures.on('data', (d: string) => remit.push(d))
        let ended = false
        const finish = (): void => {
          if (ended) return
          ended = true
          remit.end()
          res.end()
        }
        ures.on('end', finish)
        ures.on('error', () => {
          finish()
          ureq.destroy()
        })
      } else {
        buffered(ures).then((raw) => {
          try {
            res.writeHead(200, { 'content-type': 'application/json' })
            res.end(JSON.stringify(openAiToAnthropicResponse(JSON.parse(raw), body.model)))
          } catch (e) {
            this.fail(res, 502, `Untranslatable upstream response: ${e instanceof Error ? e.message : e}`)
          }
        })
      }
    })
    res.on('close', () => {
      if (!res.writableFinished) ureq.destroy()
    })
    ureq.on('error', (e) => this.fail(res, 502, `Upstream unreachable: ${e.message}`))
    ureq.end(JSON.stringify(openAiReq))
  }

  private upstreamRequest(
    url: string,
    headers: Record<string, string>,
    onResponse: (res: http.IncomingMessage) => void
  ): http.ClientRequest {
    const target = new URL(url)
    const mod = target.protocol === 'https:' ? https : http
    const req = mod.request(target, { method: 'POST', headers }, onResponse)
    giveUpConnecting(req)
    return req
  }
}
