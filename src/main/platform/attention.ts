// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent } from '../../shared/protocol'
import type { MessageKey } from '../../shared/i18n'
import { mainT } from '../i18n/main-translator'

export interface AttentionHost {
  setBadge(count: number): void
  isWindowFocused(): boolean
  notify(body: string, onClick: () => void): void
  sessionTitle(sessionId: string): string | undefined
  openSession(sessionId: string): void
}

export class AttentionTracker {
  private readonly waiting = new Set<string>()

  public constructor(private readonly host: AttentionHost) {}

  public observe(event: AgentEvent): void {
    if (event.type !== 'status') return
    const waits =
      event.status === 'awaiting-permission' ||
      event.status === 'awaiting-input' ||
      event.status === 'stopped'
    if (waits === this.waiting.has(event.sessionId)) return
    if (waits) this.waiting.add(event.sessionId)
    else this.waiting.delete(event.sessionId)
    this.host.setBadge(this.waiting.size)
    if (!waits || this.host.isWindowFocused()) return
    const { t } = mainT()
    const title = this.host.sessionTitle(event.sessionId) ?? t('main.notice.aSession')
    const need: MessageKey =
      event.status === 'awaiting-input'
        ? 'main.notice.waiting.question'
        : event.status === 'stopped'
          ? 'main.notice.waiting.stopped'
          : 'main.notice.waiting.permission'
    const body = event.ask ? t('main.notice.waiting.asks', { title, ask: event.ask }) : t(need, { title })
    const sessionId = event.sessionId
    this.host.notify(body, () => this.host.openSession(sessionId))
  }
}
