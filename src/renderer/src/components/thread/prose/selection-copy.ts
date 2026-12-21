// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { copyText } from '../../lib/clipboard'
import { copyRich } from './richCopy'
import { toHtml, toMarkdown, toPlain } from './selection-format'
import { selectionBlocks } from './selection-model'

export type CopyFormat = 'formatted' | 'markdown' | 'plain'

export interface SelectionFormats {
  markdown: string
  plain: string
  html: string
}

export function selectionFormats(range: Range): SelectionFormats | null {
  const blocks = selectionBlocks(range)
  return blocks.length ? { markdown: toMarkdown(blocks), plain: toPlain(blocks), html: toHtml(blocks) } : null
}

export function copySelection(range: Range, format: CopyFormat, text: string): Promise<boolean> {
  const f = selectionFormats(range)
  if (!f) return copyText(text)
  if (format === 'plain') return copyText(f.plain)
  if (format === 'markdown') return copyText(f.markdown)
  return copyRich(f.markdown, new Blob([f.html], { type: 'text/html' }))
}
