// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { ownsWorktree, type Session } from '@shared/protocol'
import { useStore } from '../../store'
import { atWork, nestedUnder } from '../../store/nesting'
import { userTurns } from '../../store/aside-model'
import { trace } from '../lib/trace'
import { useT } from '../../i18n'
import { richT } from '../../i18n/rich'
import { ConfirmSheet, factsLine, type Fact } from './ConfirmSheet'

const log = trace('sidebar')

const SHOWN_NAMES = 5

function useTurnsOf(sessions: readonly Session[]): number {
  const threads = useStore((s) => s.threads)
  const gaps = useStore((s) => s.historyGap)
  if (sessions.some((x) => !threads[x.id] || gaps[x.id])) return 0
  return sessions.reduce((n, x) => n + userTurns(threads[x.id]!), 0)
}

function useDeletableWorktrees(ids: readonly string[], family: readonly Session[]): string[] | undefined {
  const [names, setNames] = useState<string[] | undefined>(() => (family.some(ownsWorktree) ? undefined : []))
  const key = ids.join()
  useEffect(() => {
    if (names) return
    window.api.deletableWorktrees(key.split(',')).then(setNames, () => setNames([]))
  }, [key, names])
  return names
}

interface NameRow {
  id: string
  name: string
  word?: string | undefined
}

function NameList({ rows }: { rows: readonly NameRow[] }) {
  const t = useT()
  const cut = rows.length > SHOWN_NAMES ? SHOWN_NAMES - 1 : rows.length
  return (
    <ul className="del-names">
      {rows.slice(0, cut).map((r) => (
        <li key={r.id}>
          <span className="n">{r.name}</span>
          {r.word && <span className="w">{r.word}</span>}
        </li>
      ))}
      {cut < rows.length && <li className="more">{t('chrome.rowSel.andMore', { count: rows.length - cut })}</li>}
    </ul>
  )
}

function WorktreesToo({ names, on, onChange }: { names: readonly string[]; on: boolean; onChange: (on: boolean) => void }) {
  const t = useT()
  return (
    <label className="dontask wt-also" data-tip={t('chrome.delete.worktreeTip')}>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span className="box" aria-hidden="true">
        <svg className="dontask-tick" viewBox="0 0 12 12" strokeWidth={1.8}>
          <path d="M2 6.5L4.8 9 10 3.5" />
        </svg>
      </span>
      <span>
        {names.length === 1
          ? richT(t, 'chrome.delete.worktree', { name: <b>{names[0]}</b> })
          : t('chrome.delete.worktrees', { count: names.length })}
      </span>
    </label>
  )
}

export function DeleteSheet({ sessions, onClose }: { sessions: readonly Session[]; onClose: () => void }) {
  const deleteSessions = useStore((s) => s.deleteSessions)
  const setRowSel = useStore((s) => s.setRowSel)
  const ids = sessions.map((x) => x.id)
  const nested = useStore(useShallow((s) => nestedUnder(s, ids)))
  const working = useStore(useShallow((s) => [...sessions, ...nested].filter((x) => atWork(s, x)).map((x) => x.id)))
  const worktrees = useDeletableWorktrees(ids, [...sessions, ...nested])
  const [worktreesToo, setWorktreesToo] = useState(false)
  const turns = useTurnsOf(sessions)
  const t = useT()
  if (!worktrees) return null

  const [first] = sessions as [Session]
  const several = sessions.length > 1
  const wordOf = (x: Session): string | undefined => {
    if (working.includes(x.id)) return t('chrome.delete.running')
    if (x.archived === first.archived) return undefined
    return t(x.archived ? 'chrome.delete.archived' : 'chrome.delete.notArchived')
  }
  const underOf = (x: Session): string | undefined => {
    const count = nested.filter((k) => k.parentId === x.id).length
    return count ? t('chrome.delete.under', { count }) : undefined
  }
  const names: NameRow[] = several
    ? sessions.map((x) => ({ id: x.id, name: x.title, word: underOf(x) }))
    : nested.map((x) => ({ id: x.id, name: x.title, word: wordOf(x) }))

  const facts: Fact[] = []
  if (nested.length && working.length) facts.push([working.length, t('chrome.delete.sessionsRunning', { count: working.length })])
  if (!nested.length && turns) facts.push([turns, t('chrome.facts.turns', { count: turns })])
  const line = factsLine([...facts, t('chrome.facts.cantUndo')])

  const count = nested.length
  const head = several
    ? t(count ? 'chrome.delete.severalHead' : 'chrome.rowSel.deleteHead', { count: sessions.length, nested: count })
    : t(count ? 'chrome.delete.familyHead' : 'chrome.sheet.deleteHead', { title: first.title, count })

  return (
    <ConfirmSheet
      label={t(several ? 'chrome.rowSel.deleteLabel' : 'chrome.palette.deleteSession')}
      className={several ? 'del-session del-rows' : 'del-session'}
      head={head}
      body={
        <>
          {names.length > 0 && <NameList rows={names} />}
          <div className="del-facts">{line}</div>
          {worktrees.length > 0 && <WorktreesToo names={worktrees} on={worktreesToo} onChange={setWorktreesToo} />}
        </>
      }
      danger={{
        label: t('common.delete'),
        ...(names.length > 0 && { title: t('chrome.rowSel.deleteTip') }),
        run: () => {
          log('rail-menu', { action: 'delete', sessionIds: ids, nested: count, worktrees: worktreesToo })
          if (several) setRowSel(null)
          void deleteSessions(ids, worktreesToo)
        }
      }}
      onClose={onClose}
    />
  )
}
