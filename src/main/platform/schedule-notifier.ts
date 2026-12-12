// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { BrowserWindow, Notification } from 'electron'
import type { RunWhy, ScheduledRun, ScheduledTask } from '@shared/protocol'
import { ENGINE_NAME } from '@shared/codex'
import { formatClock } from '@shared/schedule-time'
import type { ScheduleNotifier } from '../ports'
import type { Translator } from '@shared/i18n'
import { mainT } from '../i18n/main-translator'

export interface ScheduleNoticeDeps {
  enabled(): boolean
  open(sessionId: string | undefined): void
  sessionExists(sessionId: string): boolean
}

const notices = new Set<Notification>()

export function scheduleNotifier(deps: ScheduleNoticeDeps): ScheduleNotifier {
  return {
    runProblem: (task, run) => {
      if (process.env.E2E_HEADLESS === '1' || BrowserWindow.getFocusedWindow()) return
      if (!deps.enabled() || !Notification.isSupported()) return
      const notice = new Notification(scheduleNotice(task, run))
      notices.add(notice)
      notice.on('click', () => {
        notices.delete(notice)
        deps.open(run.sessionId && deps.sessionExists(run.sessionId) ? run.sessionId : undefined)
      })
      notice.show()
    }
  }
}

export function scheduleNotice(task: ScheduledTask, run: ScheduledRun): { title: string; body: string } {
  const { t } = mainT()
  const name = task.name || t('main.schedule.defaultName')
  const title =
    run.outcome === 'skipped'
      ? t('main.schedule.skipped.title', { name })
      : run.outcome === 'failed'
        ? t('main.schedule.failed.title', { name })
        : t('main.schedule.notStarted.title', { name })
  return { title, body: reason(run.why, t) }
}

function reason(why: RunWhy | undefined, t: Translator['t']): string {
  switch (why?.kind) {
    case 'previous-still-running':
      return t('main.schedule.why.previousRunning')
    case 'signed-out':
      return t('main.schedule.why.signedOut', { engine: ENGINE_NAME[why.engine] })
    case 'usage-limit':
      return why.resetsAt
        ? t('main.schedule.why.usageLimitUntil', { engine: ENGINE_NAME[why.engine], time: formatClock(why.resetsAt) })
        : t('main.schedule.why.usageLimit', { engine: ENGINE_NAME[why.engine] })
    case 'engine-unavailable':
      return t('main.schedule.why.engineUnavailable', { engine: ENGINE_NAME[why.engine] })
    case 'model-unavailable':
      return t('main.schedule.why.modelUnavailable', { model: why.model })
    case 'folder-missing':
      return t('main.schedule.why.folderMissing')
    case 'bypass-not-allowed':
      return t('main.schedule.why.bypassNotAllowed')
    case 'app-quit':
      return t('main.schedule.why.appQuit')
    default:
      return t('main.schedule.why.error')
  }
}
