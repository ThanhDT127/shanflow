// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent } from '@shared/protocol'
import type { Ports } from '../../ports'
import type { QueuedMessage } from './message-queue'

export interface InboundDeclineDeps {
  ports: Pick<Ports, 'sessionStore' | 'chatStore'>
  emit: (event: AgentEvent) => void
}

export function tellSenderDeclined(deps: InboundDeclineDeps, recipientId: string, msg: QueuedMessage): void {
  if (msg.report || msg.board) return
  const recipient = deps.ports.sessionStore.getSession(recipientId)
  if (recipient) {
    deps.ports.chatStore.appendMessage(recipientId, msg.fromId, {
      fromTitle: recipient.title,
      text: `${recipient.title} declined your message — “${msg.text.trim()}”`
    })
  }
  deps.emit({ type: 'message.declined', sessionId: msg.fromId, sendId: msg.sendId })
}
