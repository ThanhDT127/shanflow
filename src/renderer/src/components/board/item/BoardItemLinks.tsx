// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { BoardItem } from '@shared/protocol'
import { boardSessionEngine, useBoard, useBoardHost } from '../board-host'
import { useT } from '../../../i18n'
import { ENGINE_MARK } from '../../icons'
import { copyText } from '../../lib/clipboard'
import { BOARD_LINKS_FOLDED, boardLinkRows, type BoardLinkRow } from './board-item-links'
import { BoardItemGlyph } from './BoardItemGlyphs'

function useSessionTitles(): Record<string, string> {
  return useBoard(useShallow((s) => Object.fromEntries(s.sessions.map((x) => [x.id, x.title]))))
}

function SessionMark({ sessionId }: { sessionId: string }) {
  const engine = useBoard((s) => boardSessionEngine(s, sessionId))
  const Mark = ENGINE_MARK[engine]
  return <Mark className="bd-eng" />
}

function LinkRow({ row }: { row: BoardLinkRow }) {
  const t = useT()
  const host = useBoardHost()
  const isSession = row.kind === 'session'
  return (
    <button
      className="bdi-link"
      data-tip={isSession ? t('board-item.who.openSession', { name: row.name }) : t('board-item.note.copy', { name: row.ref })}
      onClick={() => (isSession ? host.openSession(row.ref) : void copyText(row.ref))}
    >
      {row.kind === 'session' ? <SessionMark sessionId={row.ref} /> : <BoardItemGlyph kind={row.kind} />}
      <span className={row.kind === 'commit' ? 'bdi-sha' : 'bdi-sub'}>{row.name}</span>
      {row.detail && <span className="bdi-sub">{row.detail}</span>}
      <span className="bdi-m">{t(`board-item.links.${row.kind}`)}</span>
    </button>
  )
}

export function BoardItemLinks({ item }: { item: BoardItem }) {
  const t = useT()
  const titles = useSessionTitles()
  const [all, setAll] = useState(false)
  const rows = boardLinkRows(item, titles)
  if (!rows.length) return null
  const shown = all ? rows : rows.slice(0, BOARD_LINKS_FOLDED)
  return (
    <section className="bdi-sec">
      <div className="bdi-sh">{t('board-item.links.title')}</div>
      {shown.map((row) => (
        <LinkRow key={`${row.kind}-${row.ref}`} row={row} />
      ))}
      {shown.length < rows.length && (
        <button className="bdi-fold" onClick={() => setAll(true)}>
          {t('board-item.links.all', { count: rows.length })}
        </button>
      )}
    </section>
  )
}
