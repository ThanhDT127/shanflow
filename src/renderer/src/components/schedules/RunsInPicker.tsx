// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import type { ProjectId, ScheduleTarget, Session } from '@shared/protocol'
import { useStore } from '../../store'
import { Check } from '../icons'
import { FilterField } from '../lib/FilterField'
import { RailMenu, type MenuPos } from '../sidebar/RailMenu'
import { WsTile } from '../titlebar/ws-tile'
import { useReturnFocus } from './focus'
import { ChevMark, FolderMark } from './marks'
import { menuUnder } from './ScheduleMenu'
import { onFilterEscape } from '../lib/overlay/escape'
import type { SegOption } from '../controls'
import { useT } from '../../i18n'

const SESSIONS_SHOWN = 40

export interface RunsIn {
  projectId: ProjectId
  target: ScheduleTarget
}

export function stepOption(e: KeyboardEvent<HTMLDivElement>): void {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
  const stops = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="option"], input'))
  const at = stops.indexOf(document.activeElement as HTMLElement)
  const next = stops[at + (e.key === 'ArrowDown' ? 1 : -1)]
  if (!next) return
  e.preventDefault()
  next.focus()
}

export function useMenuTrigger(): {
  pos: MenuPos | null
  trigger: React.RefObject<HTMLButtonElement | null>
  toggle: (e: MouseEvent<HTMLButtonElement>) => void
  close: () => void
} {
  const [pos, setPos] = useState<MenuPos | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  return { pos, trigger, toggle: (e) => setPos(pos ? null : menuUnder(e.currentTarget)), close: () => setPos(null) }
}

interface PickMenuProps {
  label: string
  pos: MenuPos
  onClose: () => void
  trigger: React.RefObject<HTMLButtonElement | null>
  children: ReactNode
}

export function PickMenu({ label, pos, onClose, trigger, children }: PickMenuProps) {
  const ref = useRef<HTMLDivElement>(null)
  useReturnFocus()
  useEffect(() => {
    const menu = ref.current
    ;(menu?.querySelector<HTMLElement>('[aria-checked="true"]') ?? menu?.querySelector<HTMLElement>('[role="option"], input'))?.focus()
  }, [])
  return (
    <RailMenu pos={pos} onClose={onClose} className="sch-menu rin-menu" menuRef={ref} alsoInside={[trigger]}>
      <div role="listbox" aria-label={label} onKeyDown={stepOption}>
        {children}
      </div>
    </RailMenu>
  )
}

export function OptionRow({ on, onPick, children }: { on: boolean; onPick: () => void; children: ReactNode }) {
  return (
    <button type="button" role="option" aria-checked={on} aria-selected={on} onClick={onPick}>
      {children}
      {on && <Check className="rm-cur" />}
    </button>
  )
}

function ProjectName({ id }: { id: ProjectId }) {
  const t = useT()
  const project = useStore((s) => s.projects.find((p) => p.id === id))
  const ws = useStore((s) => (s.workspaces.length > 1 ? s.workspaces.find((w) => w.id === project?.workspaceId) : undefined))
  return (
    <>
      {ws && <WsTile ws={ws} initial />}
      {project?.name ?? t('schedules.form.pickProject')}
    </>
  )
}

function AddProject({ onPick }: { onPick: (id: ProjectId) => void }) {
  const t = useT()
  const addProject = useStore((s) => s.addProject)
  const add = async (): Promise<void> => {
    await addProject()
    const id = useStore.getState().selectedProjectId
    if (id) onPick(id)
  }
  return (
    <button type="button" role="option" aria-selected={false} onClick={() => void add()}>
      <FolderMark />
      {t('schedules.form.addProject')}
    </button>
  )
}

function ProjectOptions({ value, onPick }: { value: ProjectId; onPick: (id: ProjectId) => void }) {
  const projects = useStore((s) => s.projects)
  if (projects.length === 0) return <AddProject onPick={onPick} />
  return projects.map((p) => (
    <OptionRow key={p.id} on={value === p.id} onPick={() => onPick(p.id)}>
      <FolderMark />
      <ProjectName id={p.id} />
    </OptionRow>
  ))
}

export function ProjectPick({ value, fixed, onPick }: { value: ProjectId; fixed: boolean; onPick: (id: ProjectId) => void }) {
  const t = useT()
  const m = useMenuTrigger()
  if (fixed)
    return (
      <span className="fixed">
        <FolderMark />
        <ProjectName id={value} />
      </span>
    )
  return (
    <>
      <button ref={m.trigger} type="button" className="pick" aria-haspopup="listbox" aria-expanded={!!m.pos} aria-label={t('schedules.form.project')} onClick={m.toggle}>
        <FolderMark />
        <ProjectName id={value} />
        <ChevMark />
      </button>
      {m.pos && (
        <PickMenu label={t('schedules.form.project')} pos={m.pos} onClose={m.close} trigger={m.trigger}>
          <ProjectOptions
            value={value}
            onPick={(id) => {
              m.close()
              onPick(id)
            }}
          />
        </PickMenu>
      )}
    </>
  )
}

export function projectSessions(sessions: readonly Session[], projectId: ProjectId): Session[] {
  return sessions
    .filter((x) => x.projectId === projectId && !x.archived && !(x.scheduledRun && !x.scheduledRun.continued))
    .sort((a, b) => b.lastActiveAt - a.lastActiveAt)
}

function SessionOptions({ projectId, value, onPick }: { projectId: ProjectId; value: string | undefined; onPick: (s: Session) => void }) {
  const t = useT()
  const sessions = useStore((s) => s.sessions)
  const [query, setQuery] = useState('')
  const q = query.toLowerCase()
  const shown = projectSessions(sessions, projectId)
    .filter((x) => !q || x.title.toLowerCase().includes(q))
    .slice(0, SESSIONS_SHOWN)
  return (
    <>
      <div className="rin-find">
        <FilterField
          placeholder={t('schedules.form.findSession')}
          aria-label={t('schedules.form.findSession')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onFilterEscape(query, () => setQuery(''))}
        />
      </div>
      {shown.map((x) => (
        <OptionRow key={x.id} on={value === x.id} onPick={() => onPick(x)}>
          <span className="hash">#</span>
          <span className="rin-t">{x.title}</span>
        </OptionRow>
      ))}
    </>
  )
}

export function SessionPill({ projectId, sessionId, fixed, onPick }: { projectId: ProjectId; sessionId: string; fixed: boolean; onPick: (s: Session) => void }) {
  const t = useT()
  const title = useStore((s) => s.sessions.find((x) => x.id === sessionId)?.title)
  const m = useMenuTrigger()
  const name = (
    <>
      <span className="hash">#</span>
      {title ?? t('schedules.row.removedSession')}
    </>
  )
  if (fixed) return <span className="fact where tf-session">{name}</span>
  return (
    <>
      <button ref={m.trigger} type="button" className="pill where tf-session" data-tip={t('schedules.form.session')} aria-haspopup="listbox" aria-expanded={!!m.pos} onClick={m.toggle}>
        {name}
        <ChevMark />
      </button>
      {m.pos && (
        <PickMenu label={t('schedules.form.session')} pos={m.pos} onClose={m.close} trigger={m.trigger}>
          <SessionOptions
            projectId={projectId}
            value={sessionId}
            onPick={(x) => {
              m.close()
              onPick(x)
            }}
          />
        </PickMenu>
      )}
    </>
  )
}

export type Tab = 'new' | 'exist'

export const tabOf = (target: ScheduleTarget): Tab => (target.kind === 'session' ? 'exist' : 'new')

const sessionTarget = (s: Session): RunsIn => ({ projectId: s.projectId, target: { kind: 'session', sessionId: s.id } })

export function useRunsInTabs(
  value: RunsIn,
  onPick: (v: RunsIn) => void
): {
  options: SegOption<Tab>[]
  switchTo: (t: Tab) => void
  pickProject: (id: ProjectId) => void
} {
  const t = useT()
  const sessions = useStore((s) => s.sessions)
  const projectName = useStore((s) => s.projects.find((p) => p.id === value.projectId)?.name)
  const [last, setLast] = useState<Partial<Record<Tab, ScheduleTarget>>>({})
  const tab = tabOf(value.target)
  const newest = projectSessions(sessions, value.projectId)[0]
  const switchTo = (t: Tab): void => {
    const kept = last[t]
    const keptHere = kept?.kind === 'session' ? projectSessions(sessions, value.projectId).some((x) => x.id === kept.sessionId) : !!kept
    const next: RunsIn | undefined = keptHere
      ? { projectId: value.projectId, target: kept! }
      : t === 'exist'
        ? newest && sessionTarget(newest)
        : { projectId: value.projectId, target: { kind: 'new-session', worktree: false } }
    if (!next) return
    setLast({ ...last, [tab]: value.target })
    onPick(next)
  }
  const pickProject = (id: ProjectId): void => {
    if (tab === 'new') return onPick({ projectId: id, target: value.target })
    const first = projectSessions(sessions, id)[0]
    onPick(first ? sessionTarget(first) : { projectId: id, target: last.new ?? { kind: 'new-session', worktree: false } })
  }
  const options: SegOption<Tab>[] = [
    { value: 'new', label: t('schedules.form.newSession') },
    {
      value: 'exist',
      label: t('schedules.form.existingSession'),
      disabled: !newest,
      tip: newest
        ? undefined
        : projectName
          ? t('schedules.form.noSessionsIn', { project: projectName })
          : t('schedules.form.noSessionsHere')
    }
  ]
  return { options, switchTo, pickProject }
}
