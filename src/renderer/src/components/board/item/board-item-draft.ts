// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { create } from 'zustand'
import type { BoardItem } from '@shared/protocol'

export interface BoardItemDraft {
  words: string
  seen: BoardItem
}

const useDrafts = create<Record<string, BoardItemDraft | undefined>>(() => ({}))

export const boardReplyKey = (item: BoardItem): string => `${item.id} reply`
export const boardSendBackKey = (item: BoardItem): string => `${item.id} send back ${item.stageId}`

export const useBoardItemDraft = (key: string): BoardItemDraft | undefined => useDrafts((s) => s[key])
export const boardItemDraft = (key: string): BoardItemDraft | undefined => useDrafts.getState()[key]
export const keepBoardItemDraft = (key: string, draft: BoardItemDraft | undefined): void => useDrafts.setState({ [key]: draft })
