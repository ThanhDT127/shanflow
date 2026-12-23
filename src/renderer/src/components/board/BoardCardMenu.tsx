// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState, type ReactNode } from 'react'
import type { Board, BoardActor, BoardItem } from '@shared/protocol'
import { BOARD_USER } from '@shared/board/board-defaults'
import { boardStagesForItem, boardTopicOf, nextBoardStage } from '@shared/board/board-read'
import { useT } from '../../i18n'
import { copyText } from '../lib/clipboard'
import { RailMenu, RailSubMenu, type MenuPos } from '../sidebar/RailMenu'
import { moveBoardCard, refocusCardAfter } from './board-act'
import { useBoard, useBoardHost, useProjectSessions } from './board-host'
import { BoardMenuInto, BoardMenuStep } from './BoardMenuStep'
import { BoardTopicPicker } from './BoardTopicPicker'
import { BoardTypeChoices } from './BoardTypeChoices'

export interface BoardCardMenuProps {
  board: Board
  item: BoardItem
  pos: MenuPos
  onClose: () => void
}

function AssignMenu({ item, onClose }: { item: BoardItem; onClose: () => void }) {
  const t = useT()
  const actOnBoard = useBoard((s) => s.actOnBoard)
  const sessions = useProjectSessions()
  const assign = (holder: BoardActor | null): void => {
    onClose()
    void actOnBoard({ op: 'assign', itemNumber: item.number, holder })
  }
  return (
    <RailSubMenu icon={null} label={t('board.cardMenu.assign')}>
      <button onClick={() => assign(BOARD_USER)}>{t('board.you')}</button>
      <div className="rail-div" />
      {sessions.map((x) => (
        <button key={x.id} onClick={() => assign({ kind: 'session', sessionId: x.id, name: x.title })}>
          {x.title}
        </button>
      ))}
      <div className="rail-div" />
      <button onClick={() => assign(null)}>{t('board.nobody')}</button>
    </RailSubMenu>
  )
}

function StatusMenu({ item, pos, onClose }: { item: BoardItem; pos: MenuPos; onClose: () => void }) {
  const t = useT()
  const s = useBoardHost().store.getState
  const set = (status: 'todo' | 'in_progress'): void => {
    onClose()
    void s().actOnBoard({ op: 'set_status', itemNumber: item.number, status })
  }
  return (
    <RailSubMenu icon={null} label={t('board.cardMenu.status')}>
      <button onClick={() => set('todo')}>{t('board.status.todo')}</button>
      <button onClick={() => set('in_progress')}>{t('board.status.in_progress')}</button>
      <button
        onClick={() => {
          onClose()
          s().setBoardForm({ kind: 'block', itemNumber: item.number, at: pos })
        }}
      >
        {t('board.cardMenu.blocked')}
      </button>
      <button
        onClick={() => {
          onClose()
          s().setBoardForm({ kind: 'hold', itemNumber: item.number, at: pos })
        }}
      >
        {t('board.cardMenu.onHold')}
      </button>
    </RailSubMenu>
  )
}

function MoveMenu({ board, item, pos, onClose }: BoardCardMenuProps) {
  const t = useT()
  const s = useBoardHost().store.getState
  return (
    <RailSubMenu icon={null} label={t('board.cardMenu.moveTo')}>
      {boardStagesForItem(board, item)
        .filter((stage) => stage.id !== item.stageId)
        .map((stage) => (
          <button
            key={stage.id}
            onClick={() => {
              onClose()
              moveBoardCard(s(), board, item, { stageId: stage.id, at: pos })
            }}
          >
            {stage.name}
          </button>
        ))}
    </RailSubMenu>
  )
}

function TopicMenu({ board, item, pos, onClose }: BoardCardMenuProps) {
  const t = useT()
  const actOnBoard = useBoard((s) => s.actOnBoard)
  const current = boardTopicOf(board, item)
  const put = (topicId: string | null): void => {
    onClose()
    if (topicId === current?.id) return
    const done = actOnBoard({ op: 'set_topic', itemNumbers: [item.number], topicId })
    if (pos.fromKeyboard) refocusCardAfter(done, item.number)
  }
  return (
    <RailMenu pos={pos} onClose={onClose} className="ctx-menu bd-menu bd-filter">
      <BoardMenuStep label={t('board.cardMenu.topic')}>
        <BoardTopicPicker board={board} picked={current?.id} onPick={put} />
        {current && (
          <>
            <div className="rail-div" role="separator" />
            <button role="menuitem" onClick={() => put(null)}>
              <span className="bd-topic-mark" />
              {t('board.topic.none')}
            </button>
          </>
        )}
      </BoardMenuStep>
    </RailMenu>
  )
}

function OpenItems({ board, item, pos, onClose, children }: BoardCardMenuProps & { children: ReactNode }) {
  const t = useT()
  const s = useBoardHost().store.getState
  const form = (kind: 'edit' | 'skip' | 'cancel'): void => {
    onClose()
    s().setBoardForm({ kind, itemNumber: item.number, at: pos })
  }
  const mine = item.holder?.kind === 'user'
  const edit = <button onClick={() => form('edit')}>{t('board.cardMenu.edit')}</button>
  const act = (op: 'take' | 'give_up' | 'take_off_hold'): void => {
    onClose()
    void s().actOnBoard({ op, itemNumber: item.number })
  }
  if (item.hold)
    return (
      <>
        {edit}
        <button onClick={() => act('take_off_hold')}>{t('board.cardMenu.offHold')}</button>
        {children}
      </>
    )
  return (
    <>
      {edit}
      <button onClick={() => act(mine ? 'give_up' : 'take')}>{t(mine ? 'board.cardMenu.giveUp' : 'board.cardMenu.take')}</button>
      <AssignMenu item={item} onClose={onClose} />
      {children}
      <RailSubMenu icon={null} label={t('board.cardMenu.type')}>
        <BoardTypeChoices board={board} item={item} pos={pos} onClose={onClose} />
      </RailSubMenu>
      <StatusMenu item={item} pos={pos} onClose={onClose} />
      <MoveMenu board={board} item={item} pos={pos} onClose={onClose} />
      <button disabled={!nextBoardStage(board, item)} onClick={() => form('skip')}>
        {t('board.cardMenu.skip')}
      </button>
    </>
  )
}

export function BoardCardMenu(props: BoardCardMenuProps) {
  const { board, item, pos, onClose } = props
  const t = useT()
  const s = useBoardHost().store.getState
  const open = useBoard((st) => st.boardItemOpen === item.number)
  const [topics, setTopics] = useState(false)
  const run = (then: () => void) => () => {
    onClose()
    then()
  }
  if (topics) return <TopicMenu key="topics" {...props} />
  const topicRow = board.topics.length > 0 && (
    <BoardMenuInto label={t(boardTopicOf(board, item) ? 'board.cardMenu.topic' : 'board.cardMenu.addToTopic')} onOpen={() => setTopics(true)} />
  )
  return (
    <RailMenu pos={pos} onClose={onClose} className="ctx-menu bd-menu">
      {!open && <button onClick={run(() => s().openBoardItem(item.number))}>{t('board.cardMenu.open')}</button>}
      {item.closed ? (
        <>
          <button onClick={run(() => void s().actOnBoard({ op: 'reopen', itemNumber: item.number }))}>{t('board.done.reopen')}</button>
          {topicRow}
        </>
      ) : (
        <OpenItems {...props}>{topicRow}</OpenItems>
      )}
      <button onClick={run(() => void copyText(`#${item.number}`))}>
        {t('board.cardMenu.copy')}
        <span className="key">#{item.number}</span>
      </button>
      <div className="rail-div" />
      {!item.closed && <button onClick={run(() => s().setBoardForm({ kind: 'cancel', itemNumber: item.number, at: pos }))}>{t('board.cardMenu.cancel')}</button>}
      <button className="danger" onClick={run(() => s().setBoardForm({ kind: 'delete', itemNumber: item.number }))}>
        {t('board.cardMenu.delete')}
      </button>
    </RailMenu>
  )
}
