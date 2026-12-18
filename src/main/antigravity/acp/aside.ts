// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { asideImages, type AsideError, type AsideQuestion } from '@shared/protocol'
import { logger } from '../../platform/logger'
import type { AsideAnswer, AsideStream, AsideUsage, ResolvedAsideSource } from '../../ports'
import { asideLeadingBlock, cleanAside } from '../../prompts/aside'
import { withCapabilities } from './agy-profile'
import { AsideTurn } from './aside-turn'
import { AcpOneShots, sendPrompt, type PromptWire, type OneShotDeps } from './one-shots'
import { PhaseClock } from './phase-clock'
import { promptBlocks } from './prompt'
import type { Lent } from './session-lend'
import { applySettings, type SessionSettings } from './session-open'
import { ModeTable } from './modes'
import type { SessionState, Usage } from './wire/types'
import type { AcpConnection } from './wire/connection'

export interface AsideFacts {
  cwd: string
  dirs: string[]
  settings: SessionSettings
}

export interface AsideDeps extends OneShotDeps {
  facts(source: ResolvedAsideSource): AsideFacts
  frame(thread: string): Promise<string | undefined>
  lend(sessionId: string, thread: string, signal: AbortSignal): Promise<Lent | undefined>
}

interface AsideJob {
  sessionId: string
  facts: AsideFacts
  frame: string | undefined
  ask: AsideQuestion
  stream: AsideStream
  clock: PhaseClock
}

const log = logger('antigravity/acp-aside')

export class AcpAsides {
  private readonly shots: AcpOneShots

  public constructor(private readonly deps: AsideDeps) {
    this.shots = new AcpOneShots(deps)
  }

  public get active(): boolean {
    return this.shots.active
  }

  public async ask(sessionId: string, source: ResolvedAsideSource, ask: AsideQuestion, stream: AsideStream): Promise<AsideAnswer | AsideError | null> {
    if (stream.signal.aborted) return null
    const facts = this.deps.facts(source)
    const clock = new PhaseClock('side chat', log)
    const lent = 'thread' in source ? await this.deps.lend(sessionId, source.thread, stream.signal) : undefined
    if (stream.signal.aborted) return lent?.release(), null
    if (lent) return this.forked(lent, { sessionId, facts, frame: '', ask, stream, clock })
    try {
      const context = 'thread' in source ? this.deps.frame(source.thread) : undefined
      return await this.shots.prompt({ ...facts, mode: 'default' }, stream.signal, async (wire, frame) => {
        clock.mark('session open')
        return this.answer(wire, { sessionId, facts, frame, ask, stream, clock })
      }, context)
    } catch (err) {
      if (!stream.signal.aborted) log.warn(`[${sessionId.slice(0, 8)}] side chat failed: ${err instanceof Error ? err.message : String(err)}`)
      return null
    } finally {
      clock.report(sessionId)
    }
  }

  public dispose(): Promise<void> {
    return this.shots.dispose()
  }

  private async forked(lent: Lent, job: AsideJob): Promise<AsideAnswer | AsideError | null> {
    const { session } = lent
    const { conn } = session
    const { signal } = job.stream
    let agyId: string | undefined
    let spared: (() => void) | undefined
    let detach: (() => void) | undefined
    try {
      const fork = await session.process.tree.spareNew(() => conn.request<SessionState & { sessionId: string }>('session/fork', { sessionId: session.acpSessionId, cwd: job.facts.cwd, mcpServers: [] }))
      spared = fork.release
      agyId = fork.value.sessionId
      this.deps.own?.(agyId)
      job.clock.mark('forked')
      if (signal.aborted) return null
      const modes = new ModeTable(session.profile, fork.value)
      await applySettings(conn, agyId, modes, { settings: job.facts.settings, mode: 'default', signal })
      const id = agyId
      return await this.answer({ conn, agyId: id, listen: (l) => void (detach = session.lend(id, { ...l, closed: () => undefined })) }, job)
    } catch (err) {
      if (!signal.aborted) log.warn(`[${job.sessionId.slice(0, 8)}] side chat on a fork failed: ${err instanceof Error ? err.message : String(err)}`)
      return null
    } finally {
      job.clock.report(job.sessionId)
      if (agyId) void closeFork(conn, agyId, signal.aborted)
      detach?.()
      spared?.()
      lent.release()
    }
  }

  private async answer(wire: PromptWire, { sessionId, facts, frame, ask, stream, clock }: AsideJob): Promise<AsideAnswer | AsideError | null> {
    const { conn, listen } = wire
    const profile = withCapabilities(this.deps.profile, conn.caps)
    const turn = new AsideTurn([facts.cwd, ...facts.dirs], stream, profile.toolNames, this.deps.where.home)
    listen({
      update: (update) => {
        if (update.sessionUpdate === 'agent_message_chunk') clock.mark('first word')
        turn.update(update)
      },
      request: (req) => turn.request(req)
    })
    const { blocks } = promptBlocks({ text: ask.question, images: asideImages(ask), carry: asideLeadingBlock(ask, frame), takesImages: !!conn.caps.promptCapabilities?.image })
    const result = await sendPrompt(wire, blocks, stream.signal)
    clock.note(usageNote(result.usage))
    const tokens = result.usage?.totalTokens ?? 0
    if (tokens) stream.onTokens(tokens)
    const text = result.stopReason === 'end_turn' ? cleanAside(turn.answer) : null
    if (text !== null) return { text, tokens, ...(result.usage ? { usage: asideUsage(result.usage, facts.settings) } : {}) }
    const refused = turn.refused.length ? `; turned down: ${turn.refused.join(' · ')}` : ''
    if (stream.signal.aborted) return null
    log.info(`[${sessionId.slice(0, 8)}] side chat ended ${result.stopReason} with no answer${refused}`)
    return turn.refused.length ? { error: 'refused', reason: 'refused', refused: turn.refused } : null
  }
}

function asideUsage(u: Usage, settings: SessionSettings): AsideUsage {
  const cached = u.cachedReadTokens ?? 0
  return {
    model: settings.model ?? settings.defaultModel,
    inputTotal: (u.inputTokens ?? 0) + cached,
    cacheRead: cached,
    cacheWrite: 0,
    output: (u.outputTokens ?? 0) + (u.thoughtTokens ?? 0)
  }
}

function usageNote(u: Usage | null | undefined): string {
  if (!u) return 'no usage'
  return `input ${u.inputTokens ?? 0} uncached, ${u.cachedReadTokens ?? 0} cache read, ${u.cachedWriteTokens ?? 0} cache write, output ${u.outputTokens ?? 0}`
}

async function closeFork(conn: AcpConnection, agyId: string, stopped: boolean): Promise<void> {
  if (stopped) conn.notify('session/cancel', { sessionId: agyId })
  if (conn.caps.sessionCapabilities?.close) await conn.request('session/close', { sessionId: agyId }).catch(() => undefined)
}
