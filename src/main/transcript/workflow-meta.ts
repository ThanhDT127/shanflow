// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export interface WorkflowMeta {
  name?: string
  description?: string
  phases: string[]
  phaseDetails?: string[]
  declared: boolean
}

const SCRIPT_CAP = 32000
const TRUNCATION_MARKER = '\n… (script truncated)'

function metaBlock(script: string): string | undefined {
  const open = script.search(/export\s+const\s+meta\s*=\s*\{/)
  if (open < 0) return undefined
  const braceStart = script.indexOf('{', open)
  if (braceStart < 0) return undefined
  let depth = 0
  for (let i = braceStart; i < script.length; i++) {
    const ch = script[i]
    if (ch === '{') depth++
    else if (ch === '}' && --depth === 0) return script.slice(braceStart, i + 1)
  }
  return undefined
}

function firstString(block: string, key: string): string | undefined {
  const m = block.match(new RegExp(`${key}\\s*:\\s*(['"\`])((?:\\\\.|(?!\\1).)*)\\1`))
  return m ? m[2] : undefined
}

function stringEnd(text: string, from: number): number {
  for (let i = from + 1; i < text.length; i++) {
    if (text[i] === '\\') i++
    else if (text[i] === text[from]) return i
  }
  return text.length
}

function phaseObjects(block: string): string[] {
  const open = block.search(/phases\s*:\s*\[/)
  if (open < 0) return []
  const out: string[] = []
  let depth = 0
  let start = 0
  for (let i = block.indexOf('[', open) + 1; i < block.length && !(depth === 0 && block[i] === ']'); i++) {
    const ch = block[i]!
    if (`'"\``.includes(ch)) i = stringEnd(block, i)
    if (ch === '{' && depth++ === 0) start = i
    if (ch === '}' && --depth === 0) out.push(block.slice(start, i + 1))
  }
  return out
}

function phaseEntries(block: string): { title: string; detail: string }[] {
  const out: { title: string; detail: string }[] = []
  for (const entry of phaseObjects(block)) {
    const title = firstString(entry, 'title')
    if (title) out.push({ title, detail: firstString(entry, 'detail') ?? '' })
  }
  return out
}

export function parseWorkflowMeta(script: string): WorkflowMeta {
  const block = metaBlock(script)
  if (block === undefined) return { phases: [], declared: false }
  const name = firstString(block, 'name')
  const description = firstString(block, 'description')
  const entries = phaseEntries(block)
  return {
    ...(name !== undefined ? { name } : {}),
    ...(description !== undefined ? { description } : {}),
    phases: entries.map((p) => p.title),
    ...(entries.some((p) => p.detail) ? { phaseDetails: entries.map((p) => p.detail) } : {}),
    declared: true
  }
}

export function capScript(script: string): string {
  return script.length > SCRIPT_CAP ? script.slice(0, SCRIPT_CAP) + TRUNCATION_MARKER : script
}
