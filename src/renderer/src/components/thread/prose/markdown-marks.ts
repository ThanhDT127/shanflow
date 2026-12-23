// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { TerminalOutputPart } from '@shared/protocol'
import type { MdastNode } from './remark-chat-breaks'
import { scanUserText, type Mark } from './userText'
import { loneToken, splitAtTokens, tokenAt, tokenLiteral, unmask, type UserToken } from './userTokens'

export interface Piece {
  literal: string
  token?: UserToken
  mark?: Mark
}

const SYNTAX = /[#$]"[^"\n]+"|\(board item "[^"\n]*"\)|\uE000\d+\uE001|\]\(|[|`]|\n\n|(\*{1,3}|_{1,3}|~~)/g
const OPENS_AFTER = /[\s([{<"'`|*_~]/
const NAME_GOES_ON = /^(?:[\w\\/]|\.\w)/

const WORD = /[^\s[\]()<>"']+/g
const FORMATTED_OR_ADDRESS = /[*~]|:\/\/|www\./
const BACKSLASH_PATH = /\w\\(?:\.?[A-Za-z0-9]|__)/

const readsAsPath = (word: string): boolean =>
  !FORMATTED_OR_ADDRESS.test(word) && ((word.includes('/') && word.includes('_')) || BACKSLASH_PATH.test(word))

function wordsOnly(text: string): string {
  const chars = text.split('')
  const opened = new Map<string, number>()
  const blank = (at: number, length: number): unknown => chars.fill(' ', at, at + length)

  const pair = (run: string, at: number): void => {
    const from = opened.get(run)
    const before = text[at - 1] ?? ' '
    const after = text.slice(at + run.length, at + run.length + 2)
    if (from !== undefined && /\S/.test(before) && !NAME_GOES_ON.test(after)) {
      blank(from, run.length)
      blank(at, run.length)
      opened.delete(run)
      return
    }
    if (OPENS_AFTER.test(before) && /^\S/.test(after)) opened.set(run, at)
    else if (/^[\\/.]/.test(after)) opened.delete(run)
  }

  for (const { 0: all, 1: run, index } of text.matchAll(SYNTAX)) {
    if (run) pair(run, index)
    if (all === '\n\n') opened.clear()
    if (/^[\uE000\]|`]/.test(all)) blank(index, all.length)
  }
  return chars.join('')
}

const HEADING_OR_ROW = /^(?:#{1,6} |\|)/
const BLOCK_START = /^(?:#{1,6} |[-*+] |\d+[.)] |>|\||```)/

function putBlocksOnTheirOwnLine(text: string, token: string): string {
  const at = text.indexOf(token)
  if (at < 0) return text
  const before = text.slice(0, at)
  const after = text.slice(at + token.length)
  const line = before.slice(before.lastIndexOf('\n') + 1)
  return `${before}${HEADING_OR_ROW.test(line) ? '\n\n' : ''}${token}${BLOCK_START.test(after) ? '\n' : ''}${after}`
}

export function maskMarks(
  folded: string,
  tokens: UserToken[],
  peers: ReadonlyMap<string, string>,
  terminals: readonly TerminalOutputPart[]
): { source: string; pieces: Piece[] } {
  const text = tokens.reduce(
    (s, token, i) => (token.k === 'paste' ? putBlocksOnTheirOwnLine(s, tokenAt(i)) : s),
    folded
  )
  const pieces: Piece[] = tokens.map((token) => ({
    token,
    literal: tokenLiteral(token)
  }))
  const words = wordsOnly(text)
  let source = ''
  let last = 0

  const put = (start: number, end: number, mark?: Mark): void => {
    source += text.slice(last, start) + tokenAt(pieces.length)
    pieces.push({ literal: text.slice(start, end), ...(mark && { mark }) })
    last = end
  }
  const putNamesUpTo = (end: number): void => {
    const from = last
    for (const { 0: word, index } of words.slice(from, end).matchAll(WORD))
      if (readsAsPath(word)) put(from + index, from + index + word.length)
  }

  for (const mark of scanUserText(words, peers, terminals)) {
    if (mark.kind === 'url') continue
    putNamesUpTo(mark.start)
    put(mark.start, mark.end, mark)
  }
  putNamesUpTo(text.length)
  return { source: source + text.slice(last), pieces }
}

interface MarkdownNode extends Omit<MdastNode, 'children'> {
  data?: object
  children?: MarkdownNode[]
  identifier?: string
}

const chip = (i: number, more: object = {}): MarkdownNode => ({
  type: 'mark',
  data: { hName: 'span', hProperties: { 'data-mark': String(i), ...more } },
  children: []
})

const isQuote = (literal: string): boolean => literal.startsWith('"')

function quoteAlone(node: MarkdownNode, literals: readonly string[]): number | null {
  if (node.type !== 'paragraph' || node.children?.length !== 1) return null
  const at = loneToken(node.children[0]!.value ?? '')
  return at !== null && isQuote(literals[at]!) ? at : null
}

const chipsIn = (words: string): MarkdownNode[] =>
  splitAtTokens(words).flatMap((p) => (typeof p === 'number' ? [chip(p)] : p ? [{ type: 'text', value: p }] : []))

export function remarkMarks(literals: readonly string[]) {
  function restore(node: MarkdownNode): void {
    const fields = node as unknown as Record<string, unknown>
    for (const [key, value] of Object.entries(fields))
      if (typeof value === 'string') fields[key] = unmask(value, literals)
  }

  function restoreAll(node: MarkdownNode): void {
    restore(node)
    node.children?.forEach(restoreAll)
  }

  const used = new Set<string>()
  let source = ''

  function noteUses(node: MarkdownNode): void {
    if (node.type === 'linkReference' || node.type === 'imageReference') used.add(node.identifier!)
    node.children?.forEach(noteUses)
  }

  function draw(node: MarkdownNode): MarkdownNode[] {
    if (node.type === 'definition' && !used.has(node.identifier!)) {
      const { start, end } = node.position!
      return [
        {
          type: 'paragraph',
          children: chipsIn(source.slice(start.offset, end.offset))
        }
      ]
    }
    if (node.type === 'text') return chipsIn(node.value ?? '')
    const code = node.type === 'inlineCode' ? loneToken(node.value ?? '') : null
    if (code !== null) return [chip(code, { 'data-code': '' })]
    const quote = quoteAlone(node, literals)
    if (quote !== null) return [chip(quote)]
    walk(node)
    return [node]
  }

  function walk(node: MarkdownNode): void {
    if (node.type === 'link' || node.type === 'linkReference') return restoreAll(node)
    restore(node)
    if (node.children) node.children = node.children.flatMap(draw)
  }

  return (tree: MarkdownNode, file: { value: unknown }): void => {
    source = String(file.value)
    used.clear()
    noteUses(tree)
    walk(tree)
  }
}
