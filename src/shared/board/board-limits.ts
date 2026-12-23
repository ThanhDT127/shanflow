// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardOutputDraft, BoardRefusal } from '@shared/protocol'
import { boardRefusal } from './board-refusals'

export const BOARD_LIMITS = {
  titleChars: 200,
  textChars: 4000,
  outputsPerStage: 50,
  aboutChars: 120,
  urlChars: 2000,
  topicNameChars: 80,
  topicDescriptionChars: 500
} as const

export function boardTextOverLimit(label: string, text: string | undefined, limit: number): BoardRefusal | undefined {
  if (text === undefined || text.length <= limit) return undefined
  return boardRefusal('too_long', `${label}: ${text.length} characters, the limit is ${limit}.`)
}

const isWebAddress = (url: string): boolean => /^https?:\/\/\S+$/i.test(url) && URL.canParse(url)

function outputRefusal(output: BoardOutputDraft): BoardRefusal | undefined {
  if (output.kind === 'text') return boardTextOverLimit('A text output', output.text, BOARD_LIMITS.textChars)
  const about = boardTextOverLimit('The line about an output', output.about, BOARD_LIMITS.aboutChars)
  if (about || (output.kind !== 'link' && output.kind !== 'pull_request')) return about
  return (
    boardTextOverLimit('The title', output.title, BOARD_LIMITS.titleChars) ??
    boardTextOverLimit('The address', output.url, BOARD_LIMITS.urlChars) ??
    (isWebAddress(output.url) ? undefined : boardRefusal('bad_address'))
  )
}

export function boardOutputsRefusal(kept: number, added: readonly BoardOutputDraft[]): BoardRefusal | undefined {
  if (kept + added.length > BOARD_LIMITS.outputsPerStage) return boardRefusal('too_many_outputs')
  for (const output of added) {
    const refusal = outputRefusal(output)
    if (refusal) return refusal
  }
  return undefined
}
