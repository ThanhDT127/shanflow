// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { logger } from '../platform/logger'
import { adoptedGuidance } from './developer-instructions'
import type { AppToolFlags } from './mcp/thread-mcp-config'
import type { RpcConnection } from './server/rpc'

export interface GuidedThreads {
  has(threadId: string): boolean
  add(threadId: string): void
}

const guidanceItem = (flags: AppToolFlags) => ({
  type: 'message',
  role: 'developer',
  content: [{ type: 'input_text', text: adoptedGuidance(flags) }]
})

const log = logger('codex/adopted')

export class AdoptedThreads {
  public constructor(private readonly guided: GuidedThreads) {}

  public async guide(rpc: RpcConnection, threadId: string, flags: AppToolFlags = {}): Promise<void> {
    if (this.guided.has(threadId)) return
    try {
      await rpc.request('thread/inject_items', { threadId, items: [guidanceItem(flags)] })
      this.guided.add(threadId)
      log.info(`thread ${threadId} was started by another client: the app's guidance is now in its history`)
    } catch (err) {
      log.warn(`thread ${threadId}: the app's guidance was not added: ${err instanceof Error ? err.message : String(err)}`)
    }
  }
}
