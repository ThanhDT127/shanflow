// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { isAbsolute, join, relative } from 'path'
import type { SmartRunTyped } from '@shared/protocol'
import type { SmartRunStore } from './smart-run-store'
import { stepsLookRisky } from './risk'

export function saveTyped(
  store: SmartRunStore,
  projectId: string,
  typed: SmartRunTyped,
  root: string
): { runId: string; created: boolean } {
  const dir = typed.dir && isAbsolute(typed.dir) ? relative(root, typed.dir) : (typed.dir ?? '')
  const steps = typed.steps.map((s) => s.trim()).filter(Boolean)
  const same = store
    .list(projectId)
    .find(
      (r) =>
        r.worktree?.path === typed.worktree?.path && (r.dir ?? '') === dir && r.steps.join('\n') === steps.join('\n')
    )
  if (same) return { runId: same.id, created: false }
  const run = store.create(projectId, steps[0] ?? '', '', typed.worktree)
  store.update(run.id, {
    ...(dir && { dir }),
    type: typed.type,
    steps,
    risk: stepsLookRisky(steps)
  })
  return { runId: run.id, created: true }
}

export const folderIn = (root: string | undefined, dir: string | undefined): string | undefined =>
  root && dir ? join(root, dir) : root
