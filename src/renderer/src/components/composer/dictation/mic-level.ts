// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
const QUIET_DB = -45
const LOUD_DB = -8

const listeners = new Set<(level: number) => void>()

export function onMicLevel(listener: (level: number) => void): () => void {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export function showMicLevel(rms: number): void {
  const level = Math.min(1, Math.max(0, (20 * Math.log10(rms) - QUIET_DB) / (LOUD_DB - QUIET_DB)))
  for (const listener of listeners) listener(level ** 2)
}
