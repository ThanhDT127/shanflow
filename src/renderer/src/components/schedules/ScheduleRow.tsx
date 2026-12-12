// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState, type KeyboardEvent } from 'react'
import type { ScheduleView } from '@shared/protocol'
import { useStore } from '../../store'
import { sessionStatus } from '../../store/session-status'
import { WsTile } from '../titlebar/ws-tile'
import { isCmdOrCtrl, isMacPlatform } from '../lib/keyboard'
import type { MenuPos } from '../sidebar/RailMenu'
import { trace } from '../lib/trace'
import { useT } from '../../i18n'
import { KebabMark, RunGlyphMark } from './marks'
import { leadGlyph, rowStatus, type RowStatus } from './list-status'
import { FixLink } from './FixLink'
import { FactDot } from '../lib/FactDot'
import { ScheduleMenu, menuUnder } from './ScheduleMenu'
import { useRowFocus } from './focus'
import {
  inSession,
  isKept,
  isRepeat,
  targetSession,
  useRunFacts,
  useScheduleActions,
  whenSummary
} from './schedule-actions'
import { Button } from '../controls'

const log = trace('schedules')

function Where({ view }: { view: ScheduleView }) {
  const t = useT()
  const project = useStore((s) => s.projects.find((p) => p.id === view.projectId))
  const ws = useStore((s) =>
    s.workspaces.length > 1 ? s.workspaces.find((w) => w.id === project?.workspaceId) : undefined
  )
  return (
    <span className="nb">
      {ws && <WsTile ws={ws} initial />}
      <span className="nbt">{project?.name ?? t('schedules.row.removedProject')}</span>
    </span>
  )
}

function Lead({ view, runSid }: { view: ScheduleView; runSid: string | undefined }) {
  const status = useStore((s) => (runSid ? sessionStatus(s, runSid) : undefined))
  const unseen = useStore((s) => (runSid ? (s.unseen[runSid] ?? false) : false))
  const glyph = leadGlyph(view, status, unseen)
  return <span className="gl">{glyph && <RunGlyphMark glyph={glyph} />}</span>
}

function RowName({ view }: { view: ScheduleView }) {
  const t = useT()
  const sid = targetSession(view.target)
  const session = useStore((s) => (sid ? s.sessions.find((x) => x.id === sid)?.title : undefined))
  const name = isRepeat(view) ? (session ?? t('schedules.row.removedSession')) : view.name
  return (
    <span className="nm" data-tip={isRepeat(view) ? undefined : name}>
      {name}
    </span>
  )
}

function StatusCell({ status, view, onResume }: { status: RowStatus; view: ScheduleView; onResume: () => void }) {
  const t = useT()
  if (!view.enabled)
    return (
      <div className="b">
        <Button
          className="resume"
          onClick={(e) => {
            e.stopPropagation()
            onResume()
          }}
        >
          {t('schedules.menu.resume')}
        </Button>
      </div>
    )
  if (status.kind === 'none') return <div className="b" />
  if (status.kind === 'next')
    return (
      <div className="b">
        <span className="when" data-tip={status.title}>
          <span className="k">{t('schedules.row.next')}</span>
          {status.text}
        </span>
      </div>
    )
  const cls = `sch-out${status.need ? ' need' : ''}${status.fail ? ' fail' : ''}`
  return (
    <div className="b">
      <span className={cls} data-tip={status.title}>
        <span>
          {status.text}
          {status.fix && (
            <>
              <FactDot />
              <FixLink fix={status.fix} view={view} />
            </>
          )}
        </span>
      </span>
    </div>
  )
}

function stepFocus(from: HTMLElement, dir: 1 | -1): void {
  const rows = Array.from(from.closest('.sch-view')?.querySelectorAll<HTMLElement>('.sch-row') ?? [])
  rows[rows.indexOf(from) + dir]?.focus()
}

interface RowProps {
  view: ScheduleView
  now: number
  runSid: string | undefined
  onDelete: (view: ScheduleView) => void
}

export function ScheduleRow({ view, now, runSid, onDelete }: RowProps) {
  const t = useT()
  const openSchedules = useStore((s) => s.openSchedules)
  const act = useScheduleActions()
  const facts = useRunFacts(view)
  const [menu, setMenu] = useState<MenuPos | null>(null)
  const more = useRef<HTMLButtonElement>(null)
  const ref = useRef<HTMLDivElement>(null)
  useRowFocus(view.id, ref)
  const status = rowStatus(view, { live: facts, needTitle: facts.needTitle, now })
  const open = (): void => {
    log('open', { id: view.id, repeat: isRepeat(view) })
    if (isRepeat(view)) act.openRepeat(view)
    else if (isKept(view)) act.edit(view)
    else openSchedules(view.id)
  }
  const onKey = (e: KeyboardEvent<HTMLDivElement>): void => {
    const row = e.currentTarget
    if (e.target !== row) return
    const run = rowKey(e, {
      ArrowDown: () => stepFocus(row, 1),
      ArrowUp: () => stepFocus(row, -1),
      Enter: open,
      ' ': () => act.setEnabled(view, !view.enabled),
      Delete: () => onDelete(view)
    })
    if (!run) return
    e.preventDefault()
    run()
  }
  return (
    <div
      ref={ref}
      className={`sch-row${view.enabled ? '' : ' paused'}${menu ? ' menu-on' : ''}`}
      tabIndex={0}
      data-tip={inSession(view) ? view.prompt : undefined}
      onClick={open}
      onKeyDown={onKey}
      onContextMenu={(e) => {
        e.preventDefault()
        setMenu({ x: e.clientX, y: e.clientY })
      }}
    >
      <Lead view={view} runSid={runSid} />
      <div className="a">
        <RowName view={view} />
        <span className="sub">
          <span>{whenSummary(view, now)}</span>
          <span className="dot">·</span>
          <Where view={view} />
        </span>
      </div>
      <StatusCell status={status} view={view} onResume={() => act.setEnabled(view, true)} />
      <button
        ref={more}
        type="button"
        className="more"
        aria-label={t('common.more')}
        data-tip={t('common.more')}
        aria-haspopup="menu"
        aria-expanded={!!menu}
        onClick={(e) => {
          e.stopPropagation()
          setMenu(menu ? null : menuUnder(e.currentTarget))
        }}
      >
        <KebabMark />
      </button>
      {menu && <ScheduleMenu view={view} pos={menu} trigger={more} onClose={() => setMenu(null)} onDelete={() => onDelete(view)} />}
    </div>
  )
}

type RowKeys = Record<'ArrowDown' | 'ArrowUp' | 'Enter' | ' ' | 'Delete', () => void>

function rowKey(e: KeyboardEvent, keys: RowKeys): (() => void) | undefined {
  if (e.key === 'Backspace') return isMacPlatform() && isCmdOrCtrl(e) ? keys.Delete : undefined
  if (e.metaKey || e.ctrlKey || e.altKey) return undefined
  return (keys as Record<string, () => void>)[e.key]
}
