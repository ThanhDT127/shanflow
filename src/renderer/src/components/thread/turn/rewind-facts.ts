// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ExternalEngine, ModelId, RewindFilesPreview, SupportedModel } from '@shared/protocol'
import { modelLabelFromRaw } from '@shared/protocol'
import type { ThreadItem } from '../../../store'
import type { State } from '../../../store/types'
import { listedModel } from '../../lib/model-label'
import { getT } from '../../../i18n'
import { textRecord } from '../../../i18n/lazy'

export type RestoreBlock = NonNullable<RewindFilesPreview['unavailableReason']> | ExternalEngine

export const RESTORE_REASON: Partial<Record<RestoreBlock, string>> = textRecord({
  codex: 'thread.rewind.reason.codex',
  antigravity: 'thread.rewind.reason.antigravity',
  'session-not-live': 'thread.rewind.reason.notLive',
  unclassified: 'thread.rewind.reason.unclassified'
})

export function restoreCounts(files: RewindFilesPreview['files']): { reverted: number; removed: number } {
  const removed = files.filter((f) => f.status === 'removed').length
  return { reverted: files.length - removed, removed }
}

export const filesLabel = (n: number): string => getT()('common.fileCount', { count: n })

export function receiptText(turn: number, restored: { reverted: number; removed: number } | undefined): {
  to: string
  files: string
} {
  const t = getT()
  const to = turn > 0 ? t('thread.rewind.toTurn', { turn: String(turn) }) : t('thread.rewind.toStart')
  if (!restored) return { to, files: t('thread.rewind.notRestored') }
  const files = filesLabel(restored.reverted + restored.removed)
  return {
    to,
    files: restored.removed
      ? t('thread.rewind.restoredFates', { files, reverted: restored.reverted, removed: restored.removed })
      : t('thread.rewind.restored', { files })
  }
}

export const turnsBefore = (items: ThreadItem[], idx: number): number =>
  items.slice(0, idx).filter((it) => it.role === 'user' && !it.steeredIn).length

const ALIAS = /^(default|opus|sonnet|haiku|fable)(\[1m\])?$/

const resolved = (v: ModelId, models: SupportedModel[]): string | undefined => {
  const listed = listedModel(v, models)
  const id = models.find((m) => m.value === listed)?.resolvedModel ?? listed
  return ALIAS.test(id) ? undefined : id
}

export function rewindModelSwitch({
  items,
  idx,
  turnWork,
  current,
  models
}: {
  items: ThreadItem[]
  idx: number
  turnWork: State['turnWork']
  current: ModelId | undefined
  models: SupportedModel[]
}): { ran: string; now: string } | undefined {
  let ran: ModelId | undefined
  for (let i = idx - 1; i >= 0; i--) {
    const work = turnWork[items[i]!.id]
    if (work) {
      ran = work.model
      break
    }
    if (items[i]!.role === 'user') break
  }
  const a = ran && resolved(ran, models)
  const b = current && resolved(current, models)
  if (!a || !b) return undefined
  const [ranLabel, nowLabel] = [modelLabelFromRaw(a), modelLabelFromRaw(b)]
  return ranLabel === nowLabel ? undefined : { ran: ranLabel, now: nowLabel }
}
