// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Ports } from '../ports'
import { logger } from '../platform/logger'
import { pathKey } from '../platform/path-key'

const wlog = logger('worktree')

const quietly = (path: string, change?: Promise<void>): Promise<void> | undefined =>
  change?.catch((e: unknown) => wlog.warn(`lock not changed for ${path}: ${e instanceof Error ? e.message : e}`))

export class WorktreeLocks {
  private last: Promise<void> = Promise.resolve()

  public constructor(private readonly ports: Pick<Ports, 'sessionStore' | 'worktreeMetaStore' | 'worktreeGit'>) {}

  public sync(projectId: string, projectPath: string, left: readonly string[] = []): Promise<void> {
    const metas = this.ports.worktreeMetaStore.listWorktreeMeta(projectId).filter((m) => !m.outside && !m.agentEntered)
    const made = new Set(metas.map((m) => pathKey(m.path)))
    const freed = new Set(left.map(pathKey))
    this.last = this.last.then(() => this.pass(projectPath, made, freed))
    return this.last
  }

  private async pass(projectPath: string, made: ReadonlySet<string>, freed: ReadonlySet<string>): Promise<void> {
    const git = this.ports.worktreeGit
    for (const w of await git.list(projectPath).catch(() => [])) {
      const used = !w.prunable && made.has(pathKey(w.path)) && this.inUse(w.path)
      if (used && !w.locked) await quietly(w.path, git.lock?.(projectPath, w.path))
      else if (!used && w.locked === 'app' && (w.prunable || freed.has(pathKey(w.path)))) await quietly(w.path, git.unlock?.(projectPath, w.path))
    }
  }

  private inUse(path: string): boolean {
    return this.ports.sessionStore.listAllSessions().some((s) => !s.archived && !!s.worktree && pathKey(s.worktree.path) === pathKey(path))
  }
}
