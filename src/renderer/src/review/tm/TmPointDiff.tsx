// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useMemo } from 'react'
import { DiffPane, type ReaderPrefs } from '../DiffPane'
import { fileSteps } from '../reader/fileSteps'
import type { SideTitle } from '../reader/ReaderBar'
import type { TimelinePoint, TimelinePointDiff } from './contract'
import { fmtPointTime } from './timelineScope'
import { usePointFile } from './usePointFile'
import { useT, type T } from '../../i18n'

export function TmPointDiff({
  sessionId,
  point,
  prev,
  turn,
  diff,
  shownPath,
  onShow,
  prefs,
  frame
}: {
  sessionId: string
  point: TimelinePoint
  prev: TimelinePoint | undefined
  turn: number | null
  diff: TimelinePointDiff | undefined
  shownPath: string | null
  onShow: (path: string) => void
  prefs: ReaderPrefs
  frame?: React.ReactNode
}) {
  const t = useT()
  const files = diff?.files ?? []
  const file = files.find((f) => f.path === shownPath) ?? files[0]
  const whole = usePointFile(sessionId, point.pointId, file)
  const shown = useMemo(() => file && (whole ? { ...file, hunks: whole.hunks } : file), [file, whole])
  if (!file) return diff ? <p className="review-empty">{t('review.tm.noLineChanges')}</p> : null
  const steps = fileSteps(files, file, (f) => onShow(f.path))
  return (
    <DiffPane
      {...prefs}
      sessionId={null}
      selected={shown}
      fullText={whole?.text}
      fileNav={steps.nav}
      files={steps.step}
      titles={tmTitles(point, file.outside ? undefined : prev, turn, t)}
      ownHead
      frame={frame}
    />
  )
}

function tmTitles(point: TimelinePoint, prev: TimelinePoint | undefined, turn: number | null, t: T): SideTitle {
  const name = (p: TimelinePoint, n: number | null): string =>
    n != null ? t('review.tm.turnAt', { n, time: fmtPointTime(p.at) }) : fmtPointTime(p.at)
  const base = prev
    ? name(prev, turn != null ? turn - 1 : null)
    : turn != null
      ? t('review.tm.beforeTurn', { n: turn })
      : t('review.tm.before')
  return { base: <span>{base}</span>, current: <span>{name(point, turn)}</span> }
}
