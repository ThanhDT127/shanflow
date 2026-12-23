// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ChangeType, DiffLine } from '@shared/protocol'

const CONTEXT = 3

export interface RecordedEdit {
  changeType: ChangeType
  hunks: DiffLine[]
}

interface Hunk {
  at: number
  lines: DiffLine[]
}

interface Cell {
  text: string
  oldNo?: number
  gone?: true
}

export const textLines = (text: string): string[] => {
  const lines = text.split(/\r?\n/)
  if (lines.at(-1) === '') lines.pop()
  return lines
}

function hunksOf(edit: RecordedEdit): Hunk[] | null {
  if (edit.changeType === 'D' && !edit.hunks.length) return null
  const hunks: Hunk[] = []
  for (const line of edit.hunks) {
    if (line.type !== 'hunk') hunks.at(-1)?.lines.push(line)
    else if (line.text.startsWith('@@ …')) return null
    else hunks.push({ at: 0, lines: [] })
  }
  for (const h of hunks) {
    const left = h.lines.filter((l) => l.type !== 'del')
    if (left.some((l) => !l.newNo)) return null
    h.at = (left[0]?.newNo ?? 1) - 1
  }
  return hunks
}

const side = (h: Hunk, not: 'add' | 'del'): string[] => h.lines.filter((l) => l.type !== not).map((l) => l.text)

const onePass = (hunks: DiffLine[]): boolean => {
  const numbers = hunks.flatMap((l) => l.newNo ?? [])
  return numbers.every((n, i) => i === 0 || n > numbers[i - 1]!)
}

export function undoEdit(after: string[], edit: RecordedEdit): string[] | null {
  const lines = [...after]
  for (const h of hunksOf(edit)?.reverse() ?? [null]) {
    if (!h) return null
    const left = side(h, 'del')
    if (left.some((text, i) => lines[h.at + i] !== text)) return null
    lines.splice(h.at, left.length, ...side(h, 'add'))
  }
  return lines
}

function applyHunk(cells: Cell[], h: Hunk): void {
  let at = 0
  for (let live = 0; at < cells.length && (live < h.at || cells[at]!.gone); at++) if (!cells[at]!.gone) live++
  for (const l of h.lines) {
    if (l.type === 'add') {
      cells.splice(at++, 0, { text: l.text })
      continue
    }
    while (cells[at]?.gone) at++
    if (l.type === 'del') cells[at]!.gone = true
    at++
  }
}

function nearChanges(rows: DiffLine[]): DiffLine[] {
  const near = rows.map((_, i) => rows.slice(Math.max(0, i - CONTEXT), i + CONTEXT + 1).some((r) => r.type !== 'ctx'))
  return rows.flatMap((row, i) => {
    if (!near[i]) return []
    return near[i - 1] ? [row] : [{ type: 'hunk', text: '@@' }, row]
  })
}

export function netDiff(before: string[], edit: RecordedEdit): DiffLine[] {
  if (onePass(edit.hunks)) return edit.hunks
  const cells: Cell[] = before.map((text, i) => ({ text, oldNo: i + 1 }))
  for (const h of hunksOf(edit) ?? []) applyHunk(cells, h)
  let newNo = 0
  const rows = cells.flatMap(({ text, oldNo, gone }): DiffLine[] => {
    if (gone) return oldNo ? [{ type: 'del', oldNo, text }] : []
    newNo++
    return [oldNo ? { type: 'ctx', oldNo, newNo, text } : { type: 'add', newNo, text }]
  })
  return nearChanges(rows)
}
