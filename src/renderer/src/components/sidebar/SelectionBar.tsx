// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { Session } from '@shared/protocol'
import { useStore, inListedWorktree } from '../../store'
import { selectedRows } from '../../store/slices/row-select'
import { userTurns } from '../../store/aside-model'
import { Close } from '../icons'
import { keyNameTip } from '../lib/chords'
import { RailMenu, RailSubMenu } from './RailMenu'
import { ArchiveGlyph, DeleteGlyph, TagGlyph } from './menu-glyphs'
import { GroupChoices } from './GroupChoices'
import { ConfirmSheet, factsLine, type Fact } from './FamilySheets'
import { archiveSelected, deleteSessions } from './selection-actions'
import { useT } from '../../i18n'

const useRows = (): Session[] => useStore(useShallow(selectedRows))
const useWorktreeIn = (): boolean => useStore((s) => selectedRows(s).some((x) => inListedWorktree(s, x)))

export function SelectionBar({ count }: { count: number }) {
  const setRowSel = useStore((s) => s.setRowSel)
  const openSelMenu = useStore((s) => s.openSelMenu)
  const askDeleteRows = useStore((s) => s.askDeleteRows)
  const worktreeIn = useWorktreeIn()
  const t = useT()
  const moveTo = t('chrome.group.moveTo')
  return (
    <div className="ms-bar no-drag" role="toolbar" aria-label={t('chrome.rowSel.label')}>
      <button aria-label={t('chrome.rowSel.clear')} {...keyNameTip(t('chrome.rowSel.clear'), { key: 'Escape' })} onClick={() => setRowSel(null)}>
        <Close />
      </button>
      <span className="ms-n" aria-live="polite">
        {t('chrome.rowSel.count', { count })}
      </span>
      <button
        aria-label={moveTo}
        data-tip={worktreeIn ? t('chrome.rowSel.worktreeStays') : moveTo}
        aria-haspopup="menu"
        aria-disabled={worktreeIn || undefined}
        onClick={(e) => {
          if (worktreeIn) return
          const r = e.currentTarget.getBoundingClientRect()
          openSelMenu({ kind: 'move', pos: { x: r.left, y: r.top } })
        }}
      >
        <TagGlyph />
      </button>
      <button aria-label={t('chrome.sheet.archive')} data-tip={t('chrome.sheet.archive')} onClick={() => void archiveSelected()}>
        <ArchiveGlyph />
      </button>
      <button className="ms-del" aria-label={t('common.delete')} data-tip={t('common.delete')} onClick={() => askDeleteRows(true)}>
        <DeleteGlyph />
      </button>
    </div>
  )
}

function VerbsMenu({ pos, rows, onClose }: { pos: { x: number; y: number }; rows: Session[]; onClose: () => void }) {
  const askDeleteRows = useStore((s) => s.askDeleteRows)
  const worktreeIn = useWorktreeIn()
  const t = useT()
  return (
    <RailMenu pos={pos} onClose={onClose} className="ctx-menu">
      {worktreeIn ? (
        <button disabled data-tip={t('chrome.rowSel.worktreeStays')}>
          <TagGlyph />
          {t('chrome.group.moveTo')}
        </button>
      ) : (
        <RailSubMenu icon={<TagGlyph />} label={t('chrome.group.moveTo')}>
          <GroupChoices sessions={rows} onClose={onClose} />
        </RailSubMenu>
      )}
      <div className="rail-div" />
      <button
        onClick={() => {
          onClose()
          void archiveSelected()
        }}
      >
        <ArchiveGlyph />
        {t('chrome.sheet.archive')}
      </button>
      <button className="danger" onClick={() => askDeleteRows(true)}>
        <DeleteGlyph />
        {t('common.delete')}
      </button>
    </RailMenu>
  )
}

function useTurnsOf(rows: readonly Session[]): number {
  const threads = useStore((s) => s.threads)
  const [read, setRead] = useState<Record<string, number>>({})
  useEffect(() => {
    let live = true
    for (const x of rows) {
      if (useStore.getState().threads[x.id]) continue
      window.api
        .getHistory(x.id, { all: true })
        .then((p) => live && setRead((r) => ({ ...r, [x.id]: p.items.filter((it) => it.kind === 'user').length })))
        .catch(() => {})
    }
    return () => {
      live = false
    }
  }, [rows])
  return rows.reduce((n, x) => n + (threads[x.id] ? userTurns(threads[x.id]!) : (read[x.id] ?? 0)), 0)
}

const SHOWN_NAMES = 5

function DeleteRowsSheet({ onClose }: { onClose: () => void }) {
  const [rows] = useState(() => selectedRows(useStore.getState()))
  const turns = useTurnsOf(rows)
  const t = useT()
  const cut = rows.length > SHOWN_NAMES ? SHOWN_NAMES - 1 : rows.length
  const facts: Fact[] = turns > 0 ? [[turns, t('chrome.facts.turns', { count: turns })]] : []
  return (
    <ConfirmSheet
      label={t('chrome.rowSel.deleteLabel')}
      className="del-session del-rows"
      head={t('chrome.rowSel.deleteHead', { count: rows.length })}
      body={
        <>
          <ul className="ms-names">
            {rows.slice(0, cut).map((x) => (
              <li key={x.id}>{x.title}</li>
            ))}
            {cut < rows.length && <li className="more">{t('chrome.rowSel.andMore', { count: rows.length - cut })}</li>}
          </ul>
          <div className="ms-fact">{factsLine([...facts, t('chrome.facts.cantUndo')])}</div>
        </>
      }
      danger={{ label: t('common.delete'), title: t('chrome.rowSel.deleteTip'), run: () => void deleteSessions(rows) }}
      onClose={onClose}
    />
  )
}

export function SelectionLayer() {
  const menu = useStore((s) => s.selMenu)
  const deleting = useStore((s) => s.selDelete)
  const openSelMenu = useStore((s) => s.openSelMenu)
  const askDeleteRows = useStore((s) => s.askDeleteRows)
  const rows = useRows()
  const close = (): void => openSelMenu(null)
  return (
    <>
      {menu && rows.length > 1 && menu.kind === 'verbs' && <VerbsMenu pos={menu.pos} rows={rows} onClose={close} />}
      {menu && rows.length > 1 && menu.kind === 'move' && (
        <RailMenu pos={menu.pos} onClose={close} up className="ctx-menu">
          <GroupChoices sessions={rows} onClose={close} />
        </RailMenu>
      )}
      {deleting && <DeleteRowsSheet onClose={() => askDeleteRows(false)} />}
    </>
  )
}
