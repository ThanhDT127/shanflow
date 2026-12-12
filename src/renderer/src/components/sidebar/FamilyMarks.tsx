// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { Session, SessionStatus } from '@shared/protocol'
import { useStore } from '../../store'
import { shownStatuses } from '../../store/session-status'
import { familyFold, nestStateWord } from '../../store/nesting'
import { ChevronRight } from '../icons'
import { trace } from '../lib/trace'
import { useT, getT } from '../../i18n'

const log = trace('sidebar')

export type RowNest =
  | { role: 'parent'; kids: readonly Session[]; folded: boolean }
  | { role: 'child'; parent: Session; last: boolean }

export function nestClass(nest: RowNest | undefined): string {
  if (!nest) return ''
  if (nest.role === 'child') return nest.last ? ' kid last' : ' kid'
  return nest.folded ? ' parent' : ' parent open'
}

export function rowTitle(
  nest: RowNest | undefined,
  title: string,
  status: SessionStatus,
  verb: string | null
): string | undefined {
  if (nest?.role !== 'child') return verb ?? undefined
  return getT()('chrome.nest.childTitle', { title, state: nestStateWord(status) })
}

function NestTwisty({ parentId, folded }: { parentId: string; folded: boolean }) {
  const toggleNestFold = useStore((s) => s.toggleNestFold)
  const t = useT()
  return (
    <i
      className="twist"
      role="button"
      data-fold
      aria-label={t(folded ? 'chrome.nest.showKids' : 'chrome.nest.hideKids')}
      data-tip={t(folded ? 'chrome.nest.expand' : 'chrome.nest.collapse')}
      aria-expanded={!folded}
      onClick={(e) => {
        e.stopPropagation()
        log('nest-fold', { sessionId: parentId, folded: !folded })
        toggleNestFold(parentId)
      }}
    >
      <ChevronRight aria-hidden="true" />
    </i>
  )
}

const LOUDEST_FIRST = ['error', 'wait', 'run'] as const

function FoldedKids({ kids }: { kids: readonly Session[] }) {
  const fold = useStore(useShallow((s) => familyFold(kids, shownStatuses(s), s.tasks)))
  const loud = LOUDEST_FIRST.filter((k) => fold[k] > 0)
  const t = useT()
  if (loud.length === 0) return null
  const n = fold.total
  return (
    <i className="kids" data-tip={t('chrome.nest.kidsTip', { n, tally: fold.tally })}>
      {loud.map((k) => (
        <Fragment key={k}>
          <span className={`s-dot ${k}`} />
          {fold[k]}
        </Fragment>
      ))}
    </i>
  )
}

export function FamilyMarks({ sessionId, nest }: { sessionId: string; nest: RowNest | undefined }) {
  if (nest?.role !== 'parent') return null
  return (
    <>
      <NestTwisty parentId={sessionId} folded={nest.folded} />
      {nest.folded && <FoldedKids kids={nest.kids} />}
    </>
  )
}
