// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardApi, BridgeFn } from '@shared/protocol'
import { command } from './command'

export const boardCommands: { [K in keyof BoardApi]: BridgeFn<K> } = {
  boardGet: command('boardGet'),
  boardHistory: command('boardHistory'),
  boardApply: command('boardApply'),
  boardOutputs: command('boardOutputs'),
  boardNamed: command('boardNamed'),
  showBoardOutput: command('showBoardOutput'),
  openBoardInWindow: command('openBoardInWindow')
}
