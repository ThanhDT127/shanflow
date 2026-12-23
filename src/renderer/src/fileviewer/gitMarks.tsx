// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { FileChange } from '@shared/protocol'
import { getT } from '../i18n'

export interface LineMark {
  kind: 'add' | 'mod' | 'del'
  change: number
  lines: number
  end?: boolean
}

export interface GitLines {
  bars: Map<number, LineMark>
  wedges: Map<number, LineMark>
  conflict: boolean
  open: (change: number) => void
}

type Run = { del: number; adds: number[] }

export function lineMarks(f: FileChange, lineCount: number): Pick<GitLines, 'bars' | 'wedges'> {
  const bars = new Map<number, LineMark>()
  const wedges = new Map<number, LineMark>()
  let change = -1
  let next = 1
  let run: Run | null = null
  const close = (): void => {
    if (!run) return
    change++
    if (run.adds.length) {
      const m: LineMark = { kind: run.del ? 'mod' : 'add', change, lines: run.adds.length }
      for (const n of run.adds) bars.set(n, m)
    } else if (next > lineCount) wedges.set(lineCount, { kind: 'del', change, lines: run.del, end: true })
    else wedges.set(next, { kind: 'del', change, lines: run.del })
    run = null
  }
  for (const h of f.hunks) {
    if (h.type === 'add' || h.type === 'del') {
      run ??= { del: 0, adds: [] }
      if (h.type === 'del') run.del++
      else {
        const at = h.newNo ?? next
        run.adds.push(at)
        next = at + 1
      }
      continue
    }
    close()
    if (h.type === 'ctx') next = (h.newNo ?? next) + 1
    else next = Number(/\+(\d+)/.exec(h.text)?.[1] ?? next)
  }
  close()
  return { bars, wedges }
}

const markTip = (m: LineMark): string => getT()('files.gutter.mark', { kind: m.kind, count: m.lines })

export function GutterMarks({ n, git }: { n: number; git: GitLines }): React.JSX.Element | null {
  const bar = git.bars.get(n)
  const wedge = git.wedges.get(n)
  if (!bar && !wedge) return null
  const mark = (m: LineMark): React.JSX.Element => (
    <button
      type="button"
      tabIndex={-1}
      className={`gm ${m.kind}${m.end ? ' end' : ''}`}
      data-change={m.change}
      data-tip={markTip(m)}
      aria-label={markTip(m)}
      onMouseEnter={(e) => light(e.currentTarget, m.change, true)}
      onMouseLeave={(e) => light(e.currentTarget, m.change, false)}
      onClick={() => git.open(m.change)}
    />
  )
  return (
    <>
      {bar && mark(bar)}
      {wedge && mark(wedge)}
    </>
  )
}

function light(mark: HTMLElement, change: number, on: boolean): void {
  for (const el of mark.closest('.fv-code')!.querySelectorAll(`.gm[data-change="${change}"]`)) el.classList.toggle('hot', on)
}

const MARKER = /^(<{7}|={7}|>{7}|\|{7})(\s|$)/

export function conflictLines(text: string): Set<number> {
  const out = new Set<number>()
  text.split('\n').forEach((l, i) => {
    if (MARKER.test(l)) out.add(i + 1)
  })
  return out
}
