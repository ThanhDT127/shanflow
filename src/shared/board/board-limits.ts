// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardOutput, BoardRefusal } from '@shared/protocol'
import { boardRefusal } from './board-refusals'

export const BOARD_LIMITS = { titleChars: 200, textChars: 4000, outputsPerStage: 50 } as const

export function boardTextOverLimit(label: string, text: string | undefined, limit: number): BoardRefusal | undefined {
  if (text === undefined || text.length <= limit) return undefined
  return boardRefusal('too_long', `${label}: ${text.length} characters, the limit is ${limit}.`)
}

export function boardOutputsOverLimit(kept: number, added: readonly BoardOutput[]): BoardRefusal | undefined {
  if (kept + added.length > BOARD_LIMITS.outputsPerStage) return boardRefusal('too_many_outputs')
  for (const output of added) {
    const over = output.kind === 'text' ? boardTextOverLimit('A text output', output.text, BOARD_LIMITS.textChars) : undefined
    if (over) return over
  }
  return undefined
}
