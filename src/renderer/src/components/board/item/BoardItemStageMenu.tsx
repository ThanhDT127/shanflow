// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { BoardItem } from '@shared/protocol'
import { useT } from '../../../i18n'
import { IconButton, SwitchMark } from '../../controls'
import { RailMenu, type MenuPos } from '../../sidebar/RailMenu'
import { BoardHeadGlyph } from '../BoardGlyphs'
import { formAt } from '../board-act'
import { useBoardHost } from '../board-host'
import type { BoardStageRow } from './board-item-stages'

function StageMenu({ item, row, pos, onClose }: { item: BoardItem; row: BoardStageRow; pos: MenuPos; onClose: () => void }) {
  const t = useT()
  const s = useBoardHost().store.getState
  const itemNumber = item.number
  const stageId = row.stage.id
  const run = (then: () => void) => () => {
    onClose()
    then()
  }
  const note = row.state === 'current' && (
    <button onClick={run(() => s().setBoardForm({ kind: 'note', itemNumber, stageId, at: pos }))}>{t('board-item.stage.addNote')}</button>
  )
  if (item.hold)
    return (
      <RailMenu pos={pos} onClose={onClose} className="ctx-menu bd-menu">
        {note}
      </RailMenu>
    )
  return (
    <RailMenu pos={pos} onClose={onClose} className="ctx-menu bd-menu">
      <button disabled={row.state === 'done' || row.state === 'skipped'} onClick={run(() => s().setBoardForm({ kind: 'skip', itemNumber, stageId, at: pos }))}>
        {t('board-item.stage.skip')}
      </button>
      <button
        role="menuitemcheckbox"
        aria-checked={row.review}
        onClick={run(() => void s().actOnBoard({ op: 'set_review', itemNumber, stageId, review: !row.review }))}
      >
        {t('board-item.stage.reviewSwitch')}
        <SwitchMark on={row.review} mini />
      </button>
      {note}
    </RailMenu>
  )
}

export function BoardItemStageMenu({ item, row }: { item: BoardItem; row: BoardStageRow }) {
  const t = useT()
  const [pos, setPos] = useState<MenuPos | null>(null)
  return (
    <>
      <IconButton
        variant="ghost"
        small
        className="bd-ib bdi-stmore"
        label={t('board-item.stage.more')}
        aria-haspopup="menu"
        aria-expanded={pos !== null}
        onClick={(e) => setPos(pos ? null : formAt(e.currentTarget, e.detail === 0))}
      >
        <BoardHeadGlyph kind="more" />
      </IconButton>
      {pos && <StageMenu item={item} row={row} pos={pos} onClose={() => setPos(null)} />}
    </>
  )
}
