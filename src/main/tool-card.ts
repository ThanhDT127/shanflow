// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { toolSeat } from '@shared/tool-kind'
import type { ActionCard, ActionKind, ActionStatus } from '@shared/protocol'
import type { FrameContentBlock } from './history/transcript-frame'
import { cardDetail, classify, extractText, label, resultLabel, showsOutput, summarize, taskCardFields } from './tool-format'
import { isDestructive, isEgress } from './tool-danger'
import { imageDataUrls } from './transcript'

export function toolCard(name: string, id: string, input: FrameContentBlock['input'], resolve: (id: string) => string) {
  const kind = classify(name)
  const card: ActionCard = {
    id, kind, name: label(name), tool: name, ...toolSeat(name),
    subtitle: summarize(name, input, resolve),
    ...cardDetail(name, input, resolve),
    destructive: isDestructive(name, input ?? {}),
    status: 'running',
    ...(isEgress(name, input ?? {}) ? { egress: true } : {}),
    ...taskCardFields(kind, input)
  }
  const message = kind === 'message' && typeof input?.message === 'string' ? input.message : ''
  return { card, output: card.prompt ? `Prompt:\n${card.prompt}` : message }
}

export function toolResult(kind: ActionKind, block: FrameContentBlock, denied: boolean, hasInitialOutput: boolean) {
  const text = extractText(block.content)
  const status: ActionStatus = block.is_error ? 'error' : 'done'
  const label = block.is_error ? undefined : resultLabel(kind, text)
  const images = block.is_error ? [] : imageDataUrls(block.content)
  const show = block.is_error ? !denied : showsOutput(kind)
  const prefix = !hasInitialOutput ? '' : kind === 'message' ? '\n\n' : '\n\nResult:\n'
  return {
    text,
    output: show && text ? prefix + text : '',
    patch: { status, ...(label !== undefined ? { resultLabel: label } : {}), ...(images.length ? { images } : {}) }
  }
}
