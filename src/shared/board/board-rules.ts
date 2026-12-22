// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardActor, BoardCommand } from '@shared/protocol'
import { finishBoardStage, moveBoardItem, setBoardStageReview, skipBoardStage } from './board-flow'
import {
  assignBoardItem,
  cancelBoardItem,
  createBoardItem,
  deleteBoardItem,
  editBoardItem,
  giveUpBoardItem,
  noteOnBoardItem,
  reopenBoardItem,
  reorderBoardItem,
  setBoardItemStatus,
  takeBoardItem
} from './board-items'
import { approveBoardItem, sendBackBoardItem } from './board-review'
import { saveBoardStages, saveBoardTypes, switchBoard } from './board-setup'
import { refuseBoard, type BoardApplyContext, type BoardRuling, type BoardStep } from './board-step'

export type { BoardApplied, BoardApplyContext, BoardReviewEnded, BoardRuling } from './board-step'

type BoardOp = BoardCommand['op']
type BoardCommandRule = { [K in BoardOp]: (step: BoardStep, command: Extract<BoardCommand, { op: K }>) => BoardRuling }

const BOARD_COMMAND_RULES: BoardCommandRule = {
  create: createBoardItem,
  edit: editBoardItem,
  reorder: reorderBoardItem,
  move: moveBoardItem,
  take: takeBoardItem,
  give_up: giveUpBoardItem,
  assign: assignBoardItem,
  set_status: setBoardItemStatus,
  note: noteOnBoardItem,
  finish: finishBoardStage,
  skip: skipBoardStage,
  set_review: setBoardStageReview,
  approve: approveBoardItem,
  send_back: sendBackBoardItem,
  cancel: cancelBoardItem,
  reopen: reopenBoardItem,
  delete: deleteBoardItem,
  switch: switchBoard,
  save_stages: saveBoardStages,
  save_types: saveBoardTypes
}

const USER_ONLY_OPS: ReadonlySet<BoardOp> = new Set<BoardOp>([
  'assign',
  'set_review',
  'cancel',
  'reopen',
  'delete',
  'switch',
  'save_stages',
  'save_types'
])

const SETUP_OPS: ReadonlySet<BoardOp> = new Set<BoardOp>(['switch', 'save_stages', 'save_types'])

export function applyBoardCommand(
  board: Board,
  actor: BoardActor,
  command: BoardCommand,
  context: BoardApplyContext
): BoardRuling {
  if (actor.kind === 'session' && USER_ONLY_OPS.has(command.op)) return refuseBoard('user_only')
  if (!board.on && !SETUP_OPS.has(command.op)) return refuseBoard('board_off')
  const rule = BOARD_COMMAND_RULES[command.op] as (step: BoardStep, command: BoardCommand) => BoardRuling
  return rule({ board, actor, context }, command)
}
