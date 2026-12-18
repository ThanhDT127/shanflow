// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export type ProtoValue = number | Uint8Array

export interface ProtoField {
  n: number
  v: ProtoValue
}

const decoder = new TextDecoder()

function varint(b: Uint8Array, at: number): [number, number] {
  let value = 0
  let scale = 1
  let i = at
  for (;;) {
    const byte = b[i++]
    if (byte === undefined) throw new Error('truncated varint')
    value += (byte & 0x7f) * scale
    if (byte < 0x80) return [value, i]
    scale *= 128
  }
}

function readField(b: Uint8Array, at: number): [ProtoField | undefined, number] {
  const [key, i] = varint(b, at)
  const n = Math.floor(key / 8)
  switch (key % 8) {
    case 0: {
      const [v, next] = varint(b, i)
      return [{ n, v }, next]
    }
    case 2: {
      const [len, start] = varint(b, i)
      if (start + len > b.length) throw new Error('truncated field')
      return [{ n, v: b.subarray(start, start + len) }, start + len]
    }
    case 1:
      return [undefined, i + 8]
    case 5:
      return [undefined, i + 4]
    default:
      throw new Error('unknown wire type')
  }
}

export function fieldsOf(b: Uint8Array): ProtoField[] {
  const out: ProtoField[] = []
  try {
    for (let i = 0; i < b.length; ) {
      const [field, next] = readField(b, i)
      if (field) out.push(field)
      i = next
    }
  } catch {
    return []
  }
  return out
}

export function messageAt(b: Uint8Array | undefined, path: readonly number[]): Uint8Array | undefined {
  let cur = b
  for (const n of path) {
    if (!cur) return undefined
    const v = fieldsOf(cur).find((f) => f.n === n)?.v
    cur = v instanceof Uint8Array ? v : undefined
  }
  return cur
}

export function textAt(b: Uint8Array | undefined, path: readonly number[]): string {
  const v = messageAt(b, path)
  return v ? decoder.decode(v) : ''
}

export function numberAt(b: Uint8Array | undefined, path: readonly number[]): number {
  const v = fieldsOf(messageAt(b, path.slice(0, -1)) ?? new Uint8Array()).find((f) => f.n === path.at(-1))?.v
  return typeof v === 'number' ? v : 0
}

export function timeAt(b: Uint8Array | undefined, path: readonly number[]): number {
  return numberAt(b, [...path, 1]) * 1000 + Math.floor(numberAt(b, [...path, 2]) / 1e6)
}
