// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export const withSchema = (prompt: string, schema: unknown): string =>
  `${prompt}\n\nEnd your reply with only a JSON value that matches this JSON Schema, and nothing after it:\n${JSON.stringify(schema)}`

const FENCED = /```(?:json)?\s*\n([\s\S]*?)\n```/g

function candidates(text: string): string[] {
  const out = [text.trim()]
  const fenced = [...text.matchAll(FENCED)].map((m) => m[1]!.trim())
  if (fenced.length) out.push(fenced[fenced.length - 1]!)
  for (const [open, close] of [
    ['{', '}'],
    ['[', ']']
  ] as const) {
    const from = text.indexOf(open)
    const to = text.lastIndexOf(close)
    if (from >= 0 && to > from) out.push(text.slice(from, to + 1))
  }
  return out
}

export function parseAnswer(text: string): unknown {
  for (const c of candidates(text)) {
    try {
      return JSON.parse(c) as unknown
    } catch {
    }
  }
  throw new Error('The agent’s answer had no JSON in the shape it was asked for.')
}
