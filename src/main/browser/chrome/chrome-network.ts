// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { NetworkLog, type RequestEnd, type TrafficRow } from '../net/network-log'

interface RequestSent {
  requestId: string
  request: { url: string; method: string }
  type?: string
}

interface ResponseReceived {
  requestId: string
  response: { status: number; statusText?: string; headers?: Record<string, string> }
}

interface LoadingFailed {
  requestId: string
  errorText: string
}

const TYPES: Readonly<Record<string, string>> = {
  Document: 'mainFrame',
  XHR: 'xhr',
  Fetch: 'xhr',
  CSPViolationReport: 'cspReport'
}

export class ChromeNetwork {
  private readonly log = new NetworkLog()
  private readonly open = new Map<number, Map<string, RequestEnd>>()

  public event(tabId: number, method: string, params: unknown): void {
    switch (method) {
      case 'Network.requestWillBeSent':
        return this.sent(tabId, params as RequestSent)
      case 'Network.responseReceived':
        return this.received(tabId, params as ResponseReceived)
      case 'Network.loadingFinished':
        return this.ended(tabId, params as { requestId: string }, (d) => this.log.completed(d))
      case 'Network.loadingFailed':
        return this.ended(tabId, params as LoadingFailed, (d) => this.log.failed({ ...d, error: (params as LoadingFailed).errorText }))
      case 'Page.frameNavigated': {
        const { frame } = params as { frame: { parentId?: string; url: string } }
        if (frame.parentId === undefined) this.log.committed(tabId, frame.url)
      }
    }
  }

  public rows(tabId: number): readonly TrafficRow[] {
    return this.log.rows(tabId)
  }

  public forget(tabId: number): void {
    this.log.forget(tabId)
    this.open.delete(tabId)
  }

  private sent(tabId: number, p: RequestSent): void {
    const open = this.open.get(tabId) ?? new Map<string, RequestEnd>()
    this.open.set(tabId, open)
    const type = p.type ?? 'Other'
    open.set(p.requestId, { webContentsId: tabId, url: p.request.url, method: p.request.method, resourceType: TYPES[type] ?? type.toLowerCase() })
  }

  private received(tabId: number, p: ResponseReceived): void {
    const d = this.open.get(tabId)?.get(p.requestId)
    if (!d) return
    const { status, statusText = '', headers = {} } = p.response
    d.statusCode = status
    d.statusLine = `${status} ${statusText}`.trim()
    d.responseHeaders = Object.fromEntries(Object.entries(headers).map(([name, value]) => [name, value.split('\n')]))
  }

  private ended(tabId: number, p: { requestId: string }, add: (d: RequestEnd) => void): void {
    const open = this.open.get(tabId)
    const d = open?.get(p.requestId)
    if (!d) return
    open?.delete(p.requestId)
    add(d)
  }
}
