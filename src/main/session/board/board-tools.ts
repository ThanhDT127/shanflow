// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { z, type ZodRawShape } from 'zod'
import type { Board, BoardActor, BoardItem } from '@shared/protocol'
import { boardItemByNumber, boardOpenItems, sameBoardActor } from '@shared/board/board-read'
import { boardRefusal } from '@shared/board/board-refusals'
import type { AppToolServer, SessionStore } from '../../ports'
import { BOARD_SERVER } from '../../app-mcp-names'
import type { BoardCoreRef } from './board-core'
import { applyBoardTool, boardStageIdOf, boardTypeIdOf, sameName, type BoardCaller } from './board-tool-call'
import { BOARD_TOOLS, CREATE_SHAPE, FINISH_SHAPE, LIST_SHAPE, OPEN_SHAPE, READ_SHAPE, REVIEW_SHAPE, UPDATE_SHAPE } from './board-tool-defs'
import { BOARD_HISTORY_MAX, boardListText, boardReadText } from './board-tool-text'
import { finishReply, reviewReply, updateReply } from './board-tool-replies'

export interface BoardToolDeps {
  core: BoardCoreRef
  sessions: Pick<SessionStore, 'getSession'>
}

type BoardToolName = 'board_list' | 'board_read' | 'board_create' | 'board_update' | 'board_finish' | 'board_review' | 'board_open'
type BoardToolCall = (caller: BoardCaller, args: Record<string, unknown>) => string
type Args<S extends ZodRawShape> = z.infer<z.ZodObject<S>>

const UNAVAILABLE = "The board isn't available right now."
const NOT_SHOWN = '(not shown: the user is elsewhere)'

function withArgs<S extends ZodRawShape>(tool: string, shape: S, act: (caller: BoardCaller, args: Args<S>) => string): BoardToolCall {
  return (caller, raw) => {
    const parsed = z.object(shape).safeParse(raw)
    return parsed.success ? act(caller, parsed.data) : `Error: invalid arguments for ${tool}.`
  }
}

function listFilters(board: Board, caller: BoardCaller, a: Args<typeof LIST_SHAPE>): Array<(item: BoardItem) => boolean> {
  const { stage, type, status, session } = a
  const holds = (item: BoardItem, who: string): boolean =>
    item.holder?.kind === 'session' && (item.holder.sessionId === who || sameName(item.holder.name, who))
  return [
    ...(stage === undefined ? [] : [(i: BoardItem) => i.stageId === boardStageIdOf(board, stage)]),
    ...(type === undefined ? [] : [(i: BoardItem) => i.typeId === boardTypeIdOf(board, type)]),
    ...(status === undefined ? [] : [(i: BoardItem) => i.status === status]),
    ...(a.waiting_for_review ? [(i: BoardItem) => i.status === 'in_review'] : []),
    ...(session === undefined ? [] : [(i: BoardItem) => holds(i, session)]),
    ...(a.mine ? [(i: BoardItem) => !!i.holder && sameBoardActor(i.holder, caller.actor)] : [])
  ]
}

function open(caller: BoardCaller, itemNumber: number | undefined): string {
  const { core, projectId } = caller
  if (itemNumber !== undefined && !boardItemByNumber(core.get(projectId), itemNumber)) return boardRefusal('no_such_item', `#${itemNumber}`).message
  if (core.shownSessionId() !== caller.sessionId) return `Opened the board${itemNumber === undefined ? '' : ` at #${itemNumber}`} ${NOT_SHOWN}`
  core.open(projectId, itemNumber)
  return itemNumber === undefined ? 'Opened the board' : `Opened #${itemNumber}`
}

const BOARD_TOOL_CALLS: Record<BoardToolName, BoardToolCall> = {
  board_list: withArgs('board_list', LIST_SHAPE, (caller, a) => {
    const board = caller.core.get(caller.projectId)
    const filters = listFilters(board, caller, a)
    return boardListText(board, boardOpenItems(board).filter((item) => filters.every((f) => f(item))))
  }),
  board_read: withArgs('board_read', READ_SHAPE, ({ core, projectId }, a) => {
    const board = core.get(projectId)
    const item = boardItemByNumber(board, a.number)
    if (!item) return boardRefusal('no_such_item', `#${a.number}`).message
    return boardReadText(board, item, core.history(projectId, item.id, BOARD_HISTORY_MAX))
  }),
  board_create: withArgs('board_create', CREATE_SHAPE, (caller, a) => {
    const typeId = a.type === undefined ? undefined : boardTypeIdOf(caller.core.get(caller.projectId), a.type)
    return applyBoardTool(caller, { op: 'create', title: a.title, typeId, description: a.description }, (_board, n) => `Created #${n} ${JSON.stringify(a.title)}.`)
  }),
  board_update: withArgs('board_update', UPDATE_SHAPE, updateReply),
  board_finish: withArgs('board_finish', FINISH_SHAPE, finishReply),
  board_review: withArgs('board_review', REVIEW_SHAPE, reviewReply),
  board_open: withArgs('board_open', OPEN_SHAPE, (caller, a) => open(caller, a.number))
}

const isBoardToolName = (tool: string): tool is BoardToolName => Object.hasOwn(BOARD_TOOL_CALLS, tool)

class BoardTools {
  public constructor(private readonly deps: BoardToolDeps) {}

  public call(origin: string, tool: string, args: Record<string, unknown>): string {
    const core = this.deps.core.current
    const session = this.deps.sessions.getSession(origin)
    if (!core || !session) return UNAVAILABLE
    if (!core.isOn(session.projectId)) return boardRefusal('board_off').message
    if (!isBoardToolName(tool)) return `Error: unknown tool "${tool}" on ${BOARD_SERVER}.`
    const actor: BoardActor = { kind: 'session', sessionId: session.id, name: session.title }
    return BOARD_TOOL_CALLS[tool]({ core, projectId: session.projectId, sessionId: session.id, actor }, args)
  }
}

export function boardToolServer(deps: BoardToolDeps): AppToolServer {
  const tools = new BoardTools(deps)
  return { name: BOARD_SERVER, tools: BOARD_TOOLS, call: async (origin, tool, args) => tools.call(origin, tool, args) }
}
