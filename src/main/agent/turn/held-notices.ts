// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { HookCallback } from '@anthropic-ai/claude-agent-sdk'

const NOTICE = /<task-notification>([\s\S]*?)<\/task-notification>/g

function killedTasks(prompt: string): string[] {
  if (prompt.replace(NOTICE, '').trim()) return []
  const heads = [...prompt.matchAll(NOTICE)].map(([, body = '']) => body.split('<result>', 1)[0]!)
  const ids = heads.map((h) => (h.includes('<status>killed</status>') ? /<task-id>([^<]+)<\/task-id>/.exec(h)?.[1] : undefined))
  return ids.every((id) => id !== undefined) ? ids : []
}

export class HeldNotices {
  private readonly ended = new Set<string>()
  private readonly heldIds = new Set<string>()
  private readonly held: string[] = []

  public expect(taskIds: readonly string[]): void {
    for (const id of taskIds) this.ended.add(id)
  }

  public holds(taskId: string): boolean {
    return this.ended.has(taskId) || this.heldIds.has(taskId)
  }

  public readonly onPrompt: HookCallback = async (input) => {
    if (input.hook_event_name !== 'UserPromptSubmit') return {}
    const ids = killedTasks(input.prompt)
    if (ids.length && ids.every((id) => this.ended.delete(id))) {
      this.held.push(input.prompt)
      for (const id of ids) this.heldIds.add(id)
      return { decision: 'block', reason: 'Held for the next message.' }
    }
    this.ended.clear()
    this.heldIds.clear()
    const additionalContext = this.held.splice(0).join('\n')
    return additionalContext ? { hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext } } : {}
  }
}
