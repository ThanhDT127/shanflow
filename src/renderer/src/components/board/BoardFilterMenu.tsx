// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardItemStatus } from '@shared/protocol'
import { useBoard } from './board-host'
import { useT } from '../../i18n'
import { Field } from '../controls'
import { RailMenu, RailSubMenu, type MenuPos } from '../sidebar/RailMenu'
import { Tick } from '../sidebar/menu-glyphs'
import { boardHolderKey, boardHolders, type BoardFilter } from './board-filter'

export const BOARD_STATUSES: readonly BoardItemStatus[] = ['todo', 'in_progress', 'blocked', 'in_review']

function Choice({ on, label, pick }: { on: boolean; label: string; pick: () => void }) {
  return (
    <button role="menuitemcheckbox" aria-checked={on} onClick={pick}>
      {label}
      <Tick on={on} />
    </button>
  )
}

export interface BoardFilterMenuProps {
  board: Board
  pos: MenuPos
  inside: React.RefObject<HTMLElement | null>
  onClose: () => void
}

export function BoardFilterMenu({ board, pos, inside, onClose }: BoardFilterMenuProps) {
  const t = useT()
  const filter = useBoard((s) => s.boardFilter)
  const setBoardFilter = useBoard((s) => s.setBoardFilter)
  const flip = <K extends 'status' | 'typeId' | 'holder'>(key: K, value: BoardFilter[K]): void =>
    setBoardFilter({ [key]: filter[key] === value ? null : value })
  return (
    <RailMenu pos={pos} onClose={onClose} beside alsoInside={[inside]} className="ctx-menu bd-menu">
      <Field
        autoFocus
        className="bd-search"
        aria-label={t('board.filter.search')}
        placeholder={t('board.filter.search')}
        value={filter.query}
        onChange={(e) => setBoardFilter({ query: e.target.value })}
      />
      <Choice on={filter.review} label={t('board.filter.review')} pick={() => setBoardFilter({ review: !filter.review })} />
      <RailSubMenu icon={null} label={t('board.filter.status')}>
        {BOARD_STATUSES.map((status) => (
          <Choice key={status} on={filter.status === status} label={t(`board.status.${status}`)} pick={() => flip('status', status)} />
        ))}
      </RailSubMenu>
      <RailSubMenu icon={null} label={t('board.filter.type')}>
        {board.types.map((type) => (
          <Choice key={type.id} on={filter.typeId === type.id} label={type.name} pick={() => flip('typeId', type.id)} />
        ))}
      </RailSubMenu>
      <RailSubMenu icon={null} label={t('board.filter.session')}>
        {boardHolders(board).map((holder) => (
          <Choice
            key={boardHolderKey(holder)}
            on={filter.holder === boardHolderKey(holder)}
            label={holder.kind === 'user' ? t('board.you') : holder.name}
            pick={() => flip('holder', boardHolderKey(holder))}
          />
        ))}
      </RailSubMenu>
    </RailMenu>
  )
}
