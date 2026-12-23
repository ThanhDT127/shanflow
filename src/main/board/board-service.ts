// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardActor, BoardApplyResult, BoardCommand, BoardEvent, BoardHistoryLine } from '@shared/protocol'
import { applyBoardCommand, type BoardReviewEnded } from '@shared/board/board-rules'
import type { BoardStore } from '../ports/board-store'

export interface BoardServiceDeps {
  readonly store: BoardStore
  emit(event: BoardEvent): void
  readonly onReviewEnded?: ((projectId: string, ended: BoardReviewEnded) => string | undefined) | undefined
  readonly now?: (() => number) | undefined
  readonly newId?: (() => string) | undefined
}

export class BoardService {
  private readonly boards = new Map<string, Board>()
  private readonly now: () => number
  private readonly newId: () => string

  public constructor(private readonly deps: BoardServiceDeps) {
    this.now = deps.now ?? Date.now
    this.newId = deps.newId ?? (() => crypto.randomUUID())
  }

  public get(projectId: string): Board {
    const loaded = this.boards.get(projectId)
    if (loaded) return loaded
    const board = this.deps.store.load(projectId)
    this.boards.set(projectId, board)
    return board
  }

  public isOn(projectId: string): boolean {
    return this.get(projectId).on
  }

  public history(projectId: string, itemId: string, limit?: number): BoardHistoryLine[] {
    return this.deps.store.readHistory(projectId, itemId, limit)
  }

  public apply(actor: BoardActor, projectId: string, command: BoardCommand): BoardApplyResult {
    const ruling = applyBoardCommand(this.get(projectId), actor, command, { at: this.now(), newId: this.newId() })
    if ('refused' in ruling) return { ok: false, refusal: ruling.refused }
    this.deps.store.save(projectId, ruling.board)
    this.boards.set(projectId, ruling.board)
    const told = ruling.reviewEnded && this.deps.onReviewEnded?.(projectId, ruling.reviewEnded)
    const lines = told ? ruling.lines.map((line) => ({ ...line, action: `${line.action} · told ${told}` })) : ruling.lines
    if (lines.length > 0) this.deps.store.appendHistory(projectId, lines)
    this.deps.emit({ type: 'board.changed', projectId, change: ruling.change })
    return ruling.itemNumber === undefined ? { ok: true } : { ok: true, itemNumber: ruling.itemNumber }
  }
}
