// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { FrameContentBlock } from '../../history/transcript-frame'
import { MessageBlocks } from '../../transcript/message-blocks'
import type { SdkMessage } from '../messages'
import type { ThinkingBlock } from './thinking-accumulator'

export interface FrameBlock {
  block: FrameContentBlock
  itemId: string
  note: boolean
  streamed: boolean
}

export class FrameBlocks {
  private readonly blocks = new MessageBlocks()

  public read(msg: SdkMessage, banked: readonly ThinkingBlock[]): FrameBlock[] {
    const uuid = (msg as { uuid?: string }).uuid ?? ''
    let thinking = 0
    return (msg.message?.content ?? []).map((block) => {
      const { id, note } = this.blocks.next(msg.message?.id ?? uuid, block.type)
      const streamed = block.type === 'thinking' && !!banked[thinking++]?.text.trim()
      return { block, itemId: note ? id : uuid, note, streamed }
    })
  }
}
