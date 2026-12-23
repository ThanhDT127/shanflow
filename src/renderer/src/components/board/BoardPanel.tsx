// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect } from 'react'
import type { InAppPlacement } from '@shared/protocol'
import { useStore } from '../../store'
import { boardProjectId } from '../../store/slices/board-surface'
import { toolInWindow } from '../../store/tool-scope'
import { useT } from '../../i18n'
import { PlacementShell } from '../lib/placement/PlacementShell'
import { useListSplit } from '../lib/placement/ListStop'
import { TEST_IDS } from '../../testids'
import { BOARD_MODES } from './board-modes'
import { BoardOff } from './BoardOff'
import { BoardBody, boardHead, useBoardItemSlide } from './BoardBody'
import { BoardHostProvider } from './board-host'
import { useMainBoardHost } from './main-board-host'

export interface BoardPanelProps {
  placement: InAppPlacement
}

export function BoardPanel({ placement }: BoardPanelProps) {
  const held = useStore((s) => toolInWindow(s, 'board'))
  return held ? null : <BoardPanelShown placement={placement} />
}

function BoardPanelShown({ placement }: BoardPanelProps) {
  const t = useT()
  const projectId = useStore(boardProjectId)
  const host = useMainBoardHost(projectId)
  const board = useStore((s) => (projectId ? s.boards[projectId] : undefined))
  const itemNumber = useStore((s) => s.boardItemOpen)
  const placeBoard = useStore((s) => s.placeBoard)
  const closeBoard = useStore((s) => s.closeBoard)
  const loadBoard = useStore((s) => s.loadBoard)
  const on = !!board?.on
  const { stop, probe } = useListSplit('board', placement, on && itemNumber !== null, { itemKey: itemNumber })
  const lt = useBoardItemSlide(board, on ? itemNumber : null, stop)
  const head = boardHead(board, itemNumber, !stop.beside && !lt.cover)
  useEffect(() => {
    if (projectId) void loadBoard(projectId)
  }, [projectId, loadBoard])

  return (
    <BoardHostProvider value={host}>
      <PlacementShell
        className="board-panel"
        placement={placement}
        allowedModes={BOARD_MODES}
        onPlacement={placeBoard}
        widthTool="board"
        floatOpening="540px"
        draggable
        resizable
        label={t('board.title')}
        title={head.title}
        actions={head.actions}
        lead={lt.toggle}
        closeInDock
        onClose={closeBoard}
        closeTitle={t('board.close')}
      >
        <div className="bd-root" data-testid={TEST_IDS.boardPanel}>
          {board && (on ? <BoardBody board={board} guess={placement === 'full' ? 'columns' : 'list'} stop={stop} slide={lt.slide} /> : <BoardOff />)}
        </div>
        {probe}
      </PlacementShell>
    </BoardHostProvider>
  )
}
