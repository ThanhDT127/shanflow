// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SmartRunPatch, SmartRunTyped, SmartRunWorktree } from '@shared/protocol'
import { projectFolders } from '../../smart-run/project-folders'
import type { HandlerContext, HandlersFor } from '../handler-context'

export function smartRunHandlers(
  ctx: HandlerContext
): HandlersFor<
  | 'listSmartRuns'
  | 'createSmartRun'
  | 'typeSmartRun'
  | 'smartRunFolders'
  | 'updateSmartRun'
  | 'deleteSmartRun'
  | 'reanalyzeSmartRun'
  | 'runSmartRun'
  | 'stopSmartRun'
  | 'restartSmartRun'
  | 'steerSmartRun'
  | 'answerSmartRun'
> {
  return {
    listSmartRuns: (projectId: string) => ctx.smartRuns.list(projectId),
    createSmartRun: (projectId: string, name: string, description: string, worktree?: SmartRunWorktree) => {
      const made = ctx.smartRuns.create(projectId, name, description, worktree)
      ctx.analytics.count('smartRun.created')
      return made
    },
    typeSmartRun: (projectId: string, typed: SmartRunTyped) => {
      const made = ctx.smartRuns.createTyped(projectId, typed)
      if (made.created) ctx.analytics.count('smartRun.created')
      return { runId: made.runId }
    },
    smartRunFolders: (root: string) => projectFolders(root),
    updateSmartRun: (runId: string, patch: SmartRunPatch) => ctx.smartRuns.update(runId, patch),
    deleteSmartRun: (runId: string) => ctx.smartRuns.delete(runId),
    reanalyzeSmartRun: (runId: string) => ctx.smartRuns.reanalyze(runId),
    runSmartRun: (runId: string, confirmed?: boolean) => {
      ctx.analytics.count('smartRun.ran')
      return ctx.smartRuns.run(runId, confirmed === true)
    },
    stopSmartRun: (runId: string) => ctx.smartRuns.stop(runId),
    restartSmartRun: (runId: string) => {
      ctx.analytics.count('smartRun.ran')
      return ctx.smartRuns.restart(runId)
    },
    steerSmartRun: (runId: string, text: string) => ctx.smartRuns.steer(runId, text),
    answerSmartRun: (runId: string, text: string) => ctx.smartRuns.answer(runId, text)
  }
}
