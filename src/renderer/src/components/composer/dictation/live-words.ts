// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { caretText, insertNodeAtCaret } from '../caret-edit'
import { serialize } from '../mention'

export type LiveWords = { text: string; final: boolean } | { end: 'keep' | 'drop' }

const SENTENCE_START = /(^|[.!?\n])\s*$/
const capitalized = (text: string): string => text.charAt(0).toLocaleUpperCase() + text.slice(1)

function caretIn(el: HTMLElement): Selection | null {
  const sel = window.getSelection()
  return sel?.rangeCount && el.contains(sel.getRangeAt(0).startContainer) ? sel : null
}

function opened(el: HTMLElement): HTMLElement {
  const live = document.createElement('span')
  live.className = 'dict-live'
  const prior = caretIn(el) ? caretText(el, 'before') : serialize(el).text
  live.dataset.lead = /\S$/.test(prior) ? ' ' : ''
  if (SENTENCE_START.test(prior)) live.dataset.cap = ''
  insertNodeAtCaret(el, live)
  return live
}

function caretAfter(sel: Selection, node: Node): void {
  const after = document.createRange()
  after.setStartAfter(node)
  sel.removeAllRanges()
  sel.addRange(after)
}

function write(live: HTMLElement, shown: string): void {
  const sel = caretIn(live)
  const typed = (live.textContent ?? '').slice(live.dataset.shown?.length ?? 0)
  live.dataset.shown = shown
  live.textContent = shown
  const last = typed ? document.createTextNode(typed) : live
  if (typed) live.after(last)
  if (sel) caretAfter(sel, last)
}

function turnPlain(el: HTMLElement): void {
  const marked = el.querySelectorAll('.dict-said, .dict-live')
  if (!marked.length) return
  const sel = caretIn(el)
  const caret = document.createTextNode('')
  if (sel?.isCollapsed) sel.getRangeAt(0).insertNode(caret)
  for (const words of marked) words.replaceWith(...words.childNodes)
  if (sel && caret.isConnected) caretAfter(sel, caret)
  caret.remove()
}

export function showLiveWords(el: HTMLElement, words: LiveWords): void {
  const found = el.querySelector<HTMLElement>('.dict-live')
  if ('end' in words) {
    if (words.end === 'drop') found?.remove()
    return turnPlain(el)
  }
  if (!found && !words.text) return
  const live = found ?? opened(el)
  write(live, words.text && (live.dataset.lead ?? '') + (live.dataset.cap === undefined ? words.text : capitalized(words.text)))
  if (!words.final) return
  if (words.text) live.className = 'dict-said'
  else live.remove()
}
