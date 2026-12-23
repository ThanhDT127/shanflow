// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardItem } from '@shared/protocol'
import {
  boardItemWaitsForUser,
  boardStageIndex,
  boardStageName,
  boardStageRecord,
  boardStagesForItem,
  boardTypeOf
} from '@shared/board/board-read'
import type { MessageKey } from '@shared/i18n'
import { useStore } from '../../store'
import { BoardStatusMark } from '../board/marks/BoardStatusMark'
import { boardItemMark, type BoardMark } from '../board/marks/board-mark'
import { EngineMark } from '../engines/EngineMark'
import { boardItemState, type BoardItemState } from './board-pick'
import { boardHolderLive } from './board-ref-store'
import { useT } from '../../i18n'
import { TEST_IDS } from '../../testids'

const STATE_LABEL: Record<BoardItemState, MessageKey> = {
  todo: 'board-picker.status.todo',
  in_progress: 'board-picker.status.in_progress',
  blocked: 'board-picker.status.blocked',
  on_hold: 'board-picker.status.on_hold',
  in_review: 'board-picker.status.in_review',
  waiting: 'board-picker.status.waiting'
}

function BoardMenuRow({ board, item, index, active, setHi, onPick }: RowProps) {
  const live = useStore((s) => boardHolderLive(s, item))
  const waits = boardItemWaitsForUser(board, item)
  return (
    <div
      id={`mention-opt-${index}`}
      role="option"
      aria-selected={active}
      className={`cp-opt${active ? ' sel' : ''}`}
      onMouseEnter={() => setHi(index)}
      onMouseDown={(e) => {
        e.preventDefault()
        onPick(index)
      }}
    >
      <BoardStatusMark mark={boardItemMark(board, item)} live={live} />
      <span className="bdp-num">#{item.number}</span>
      <span className="ot">{item.title}</span>
      <span className={`bdp-stage${waits ? ' need' : ''}`}>{boardStageName(board, item.stageId)}</span>
    </div>
  )
}

interface RowProps {
  board: Board
  item: BoardItem
  index: number
  active: boolean
  setHi: (i: number) => void
  onPick: (i: number) => void
}

function BoardItemHolder({ item }: { item: BoardItem }) {
  const t = useT()
  const holder = item.holder
  const session = useStore((s) => (holder?.kind === 'session' ? s.sessions.find((x) => x.id === holder.sessionId) : undefined))
  const live = useStore((s) => boardHolderLive(s, item))
  if (!holder) return <div className="bdp-who">{t('board-picker.who.nobody')}</div>
  if (holder.kind === 'user') return <div className="bdp-who">{t('board-picker.who.you')}</div>
  return (
    <div className="bdp-who">
      {session && <EngineMark engine={session.engine ?? 'claude'} className="bdp-eng" />}
      {holder.name}
      {live && <span className="bdp-live" role="img" aria-label={t('board-picker.who.live')} data-tip={t('board-picker.who.live')} />}
    </div>
  )
}

function stageMark(board: Board, item: BoardItem, stageId: string): BoardMark {
  if (boardStageRecord(item, stageId).skipped) return 'skip'
  const at = boardStageIndex(board, stageId)
  const current = boardStageIndex(board, item.stageId)
  return at < current ? 'done' : at === current ? boardItemMark(board, item) : 'todo'
}

function BoardItemDetail({ board, item }: { board: Board; item: BoardItem }) {
  const t = useT()
  const live = useStore((s) => boardHolderLive(s, item))
  const status = t(STATE_LABEL[boardItemState(board, item)])
  const type = boardTypeOf(board, item)?.name ?? item.typeId
  return (
    <div className="at-preview bdp-detail">
      <div className="bdp-title">{item.title}</div>
      <div className="ap-tag lbl">{t('board-picker.meta', { number: String(item.number), type, status })}</div>
      <BoardItemHolder item={item} />
      <div className="bdp-stages">
        {boardStagesForItem(board, item).map((stage) => (
          <span key={stage.id} className={stage.id === item.stageId ? 'cur' : undefined}>
            <BoardStatusMark mark={stageMark(board, item, stage.id)} live={stage.id === item.stageId && live} />
            {stage.name}
          </span>
        ))}
      </div>
    </div>
  )
}

export function BoardMenu({
  board,
  items,
  hi,
  setHi,
  onPick
}: {
  board: Board
  items: BoardItem[]
  hi: number
  setHi: (i: number) => void
  onPick: (i: number) => void
}) {
  const t = useT()
  const sel = items[hi]
  return (
    <div className="mention-pop at-pop bdp-pop" data-testid={TEST_IDS.boardPicker}>
      <div className="at-body">
        <div className="cp-list" id="composer-menu" role="listbox" aria-label={t('board-picker.label')}>
          <div className="cp-group">
            <div className="cp-gh">
              {t('board-picker.title')} <span className="n">{items.length}</span>
            </div>
            {items.length === 0 ? (
              <div className="mp-empty">{t('board-picker.none')}</div>
            ) : (
              <div className="cp-rows">
                {items.map((item, i) => (
                  <BoardMenuRow key={item.id} board={board} item={item} index={i} active={i === hi} setHi={setHi} onPick={onPick} />
                ))}
              </div>
            )}
          </div>
        </div>
        {sel && <BoardItemDetail board={board} item={sel} />}
      </div>
    </div>
  )
}
