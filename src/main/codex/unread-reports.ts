// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentReport } from '../ports'
import type { ServerNotification } from './server/protocol/ServerNotification'
import type { ThreadItem } from './server/protocol/v2/ThreadItem'

const NO_NEW_REQUEST: ReadonlySet<ThreadItem['type']> = new Set(['agentMessage', 'reasoning', 'subAgentActivity', 'contextCompaction'])

export class UnreadReports {
  private unread: AgentReport[] = []

  public add(report: AgentReport): void {
    this.unread.push(report)
  }

  public rootFrame(n: ServerNotification): void {
    if (n.method === 'item/completed' && !NO_NEW_REQUEST.has(n.params.item.type)) this.unread = []
  }

  public take(): AgentReport[] {
    return this.unread.splice(0)
  }
}
