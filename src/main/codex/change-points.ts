// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { TurnChangePoint } from '../ports'
import { TurnChangeSet } from '../changes/turn-change-set'
import { fileDiff } from './cards'
import type { ServerNotification } from './server/protocol/ServerNotification'
import type { PatchApplyStatus } from './server/protocol/v2/PatchApplyStatus'

const WROTE: ReadonlySet<PatchApplyStatus> = new Set(['completed', 'failed'])

export class CodexChangePoints {
  private readonly seen = new Set<string>()
  private readonly changes: TurnChangeSet

  public constructor(
    private readonly cwd: string,
    private readonly prompt: string
  ) {
    this.changes = new TurnChangeSet(cwd)
  }

  public observe(n: ServerNotification): void {
    if (n.method !== 'item/completed') return
    const { item } = n.params
    if (item.type !== 'fileChange' || !WROTE.has(item.status) || this.seen.has(item.id)) return
    this.seen.add(item.id)
    for (const change of item.changes) this.changes.add(fileDiff(change, this.cwd))
  }

  public take(anchor: string | undefined): TurnChangePoint | undefined {
    return this.changes.take(anchor, this.prompt)
  }
}
