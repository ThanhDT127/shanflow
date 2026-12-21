// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment, type KeyboardEvent } from 'react'
import { useStore } from '../../store'
import type { Aside } from '../../store/types'
import { byActivity, inFlight, waitingLookup } from '../../store/aside-model'
import { dayLabel, timeLabel } from '../browser/menu/when'
import { keyText } from '../lib/chords'
import { StatusGlyph } from '../lib/StatusGlyph'
import { AsideName } from './AsideName'
import { asideName } from './asideFormat'
import { useT } from '../../i18n'

function byDay(ordered: Aside[], now: number): { label: string; asides: Aside[] }[] {
  const groups: { label: string; asides: Aside[] }[] = []
  for (const a of ordered) {
    const label = dayLabel(a.lastAskedAt, now)
    if (groups.at(-1)?.label === label) groups.at(-1)!.asides.push(a)
    else groups.push({ label, asides: [a] })
  }
  return groups
}

function RowState({ aside }: { aside: Aside }) {
  const t = useT()
  if (waitingLookup(aside))
    return (
      <span className="sg" data-tip={t('thread.band.waitingOnYou')}>
        <StatusGlyph glyph="perm" />
      </span>
    )
  if (inFlight(aside))
    return (
      <span className="sg" data-tip={t('thread.aside.answering')}>
        <StatusGlyph glyph="run" />
      </span>
    )
  return null
}

function rowTip(aside: Aside): string {
  const { lead, text } = asideName(aside)
  return `${lead ? `${lead} ` : ''}${text} · ${timeLabel(aside.lastAskedAt)}`
}

function focusNeighbour(row: HTMLElement): void {
  const rows = [...row.parentElement!.querySelectorAll<HTMLElement>('.a-row')]
  const at = rows.indexOf(row)
  ;(rows[at + 1] ?? rows[at - 1])?.focus()
}

function AsideRow({ sessionId, aside, current }: { sessionId: string; aside: Aside; current: boolean }) {
  const openAside = useStore((s) => s.openAside)
  const deleteAside = useStore((s) => s.deleteAside)
  const t = useT()
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === 'Backspace' && e.shiftKey) {
      e.preventDefault()
      focusNeighbour(e.currentTarget)
      deleteAside(sessionId, aside.id)
    } else if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
      e.preventDefault()
      openAside(aside.id)
    }
  }
  return (
    <div className={current ? 'a-row cur' : 'a-row'} role="button" tabIndex={0} onClick={() => openAside(aside.id)} onKeyDown={onKeyDown} data-tip={rowTip(aside)}>
      <span className="t">
        <AsideName aside={aside} />
      </span>
      <span className="r">
        <RowState aside={aside} />
      </span>
      <button
        type="button"
        className="del"
        aria-label={t('thread.aside.delete')}
        data-tip={t('thread.aside.delete')}
        data-key={keyText({ key: 'Backspace', shift: true })}
        onClick={(e) => {
          e.stopPropagation()
          deleteAside(sessionId, aside.id)
        }}
      >
        ✕
      </button>
    </div>
  )
}

export function AsideList({ sessionId, list, from }: { sessionId: string; list: Aside[]; from: string | undefined }) {
  return (
    <div className="aside-list">
      {byDay(byActivity(list), Date.now()).map((g) => (
        <Fragment key={g.label}>
          <div className="day">{g.label}</div>
          {g.asides.map((a) => (
            <AsideRow key={a.id} sessionId={sessionId} aside={a} current={a.id === from} />
          ))}
        </Fragment>
      ))}
    </div>
  )
}
