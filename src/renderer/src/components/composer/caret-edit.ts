// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export function insertPlainText(el: HTMLElement | null, text: string): void {
  if (!el) return
  el.focus()
  const lines = text.split('\n')
  lines.forEach((line, i) => {
    if (i > 0) document.execCommand('insertLineBreak')
    if (line) document.execCommand('insertText', false, line)
  })
}

export function caretText(el: HTMLElement | null, side: 'before' | 'after'): string {
  const sel = window.getSelection()
  if (!el || !sel || !sel.rangeCount) return ''
  const caret = sel.getRangeAt(0)
  if (!el.contains(caret.endContainer)) return ''
  const range = document.createRange()
  range.selectNodeContents(el)
  if (side === 'before') range.setEnd(caret.endContainer, caret.endOffset)
  else range.setStart(caret.endContainer, caret.endOffset)
  return range.toString()
}

export function insertNodeAtCaret(el: HTMLElement | null, node: Node): void {
  if (!el) return
  const sel = window.getSelection()
  if (!sel?.rangeCount || !el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
    el.appendChild(node)
    return
  }
  const range = sel.getRangeAt(0)
  range.deleteContents()
  range.insertNode(node)
  const after = document.createRange()
  after.setStartAfter(node)
  after.collapse(true)
  sel.removeAllRanges()
  sel.addRange(after)
}

export function deleteBeforeCaret(deleteCount: number): void {
  const sel = window.getSelection()
  if (!sel || !sel.rangeCount || deleteCount <= 0) return
  const { startContainer, startOffset } = sel.getRangeAt(0)
  if (startContainer.nodeType === Node.TEXT_NODE && startOffset >= deleteCount) {
    ;(startContainer as Text).deleteData(startOffset - deleteCount, deleteCount)
    const r = document.createRange()
    r.setStart(startContainer, startOffset - deleteCount)
    r.collapse(true)
    sel.removeAllRanges()
    sel.addRange(r)
  }
}
