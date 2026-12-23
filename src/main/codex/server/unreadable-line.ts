// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
const FRAME_START = /\{"(?:id":\d|method":")/g
const REPLY_ID = /^\{"id":(\d+)/
const ERROR_KIND = /^(?:SyntaxError: )?(.+?)(?=\s+at position|\s*[,'"(]|$)/
const REPLY_START = /\{"id":(\d+),"(?:result|error)"/g
const HEAD = 40
const NEAR = 20

export function describeUnreadableLine(line: string, pendingMethod: (id: number) => string | undefined): string {
  const { kind, at } = parseError(line)
  const frames = line.match(FRAME_START)?.length ?? 0
  const id = REPLY_ID.exec(line)?.[1]
  const answering = id === undefined ? undefined : pendingMethod(Number(id))
  return [
    `${line.length} chars`,
    `${kind} at ${at}`,
    `${frames} frame ${frames === 1 ? 'start' : 'starts'}`,
    `${line.split('�').length - 1} U+FFFD`,
    ...(answering ? [`reply to ${answering}`] : []),
    `starts ${shape(line.slice(0, HEAD))}`,
    `at the break ${shape(line.slice(Math.max(0, at - NEAR), at))}|${shape(line.slice(at, at + NEAR))}`,
    `ends ${shape(line.slice(-NEAR))}`
  ].join('; ')
}

export const replyIdsIn = (line: string): number[] => [...line.matchAll(REPLY_START)].map((m) => Number(m[1]))

function parseError(line: string): { kind: string; at: number } {
  try {
    JSON.parse(line)
    return { kind: 'not an object', at: 0 }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    const at = /at position (\d+)/.exec(message)?.[1]
    return { kind: ERROR_KIND.exec(message)?.[1] ?? 'unknown', at: at === undefined ? line.length : Number(at) }
  }
}

function shape(text: string): string {
  return text
    .replace(/[^{}[\]:,\\"0-9]/g, 'a')
    .replace(/[0-9]/g, '9')
    .replace(/"/g, '^')
    .replace(/a+/g, 'a')
    .replace(/9+/g, '9')
}
