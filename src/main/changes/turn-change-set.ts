// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ChangeType, FileChange } from '@shared/protocol'
import type { TurnChangeFile, TurnChangePoint } from '../ports'
import { pathInProject } from '../platform/project-path'
const BORN: ReadonlySet<ChangeType> = new Set(['A', 'R'])

export class TurnChangeSet {
  private readonly files = new Map<string, TurnChangeFile>()

  public constructor(private readonly cwd: string) {}

  public take(anchor: string | undefined, prompt: string): TurnChangePoint | undefined {
    if (this.files.size === 0) return undefined
    const files = [...this.files.values()]
    this.files.clear()
    return { prompt, files, ...(anchor === undefined ? {} : { checkpointUuid: anchor }) }
  }

  public add(diff: FileChange): void {
    const { changeType, additions, deletions, hunks } = diff
    const path = pathInProject(this.cwd, diff.path)
    const oldPath = diff.oldPath === undefined ? undefined : pathInProject(this.cwd, diff.oldPath)
    const source = oldPath === undefined ? undefined : this.files.get(oldPath)
    if (source) this.merge({ ...source, path, changeType: source.changeType === 'A' ? 'A' : 'R', hunks: [...source.hunks] })
    this.merge({ path, changeType, additions, deletions, hunks: [...hunks] })
    if (oldPath === undefined) return
    this.files.delete(oldPath)
    if (!source || !BORN.has(source.changeType)) this.merge({ path: oldPath, changeType: 'D', additions: 0, deletions: 0, hunks: [] })
  }

  private merge(file: TurnChangeFile): void {
    const prev = this.files.get(file.path)
    if (!prev) {
      this.files.set(file.path, file)
      return
    }
    const changeType = netChangeType(prev.changeType, file.changeType)
    if (changeType === null) {
      this.files.delete(file.path)
      return
    }
    prev.changeType = changeType
    prev.additions += file.additions
    prev.deletions += file.deletions
    prev.hunks.push(...file.hunks)
  }
}

function netChangeType(first: ChangeType, next: ChangeType): ChangeType | null {
  if (next === 'D') return BORN.has(first) ? null : 'D'
  return first === 'D' ? 'M' : first
}
