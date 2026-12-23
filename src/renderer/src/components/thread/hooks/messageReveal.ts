// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect } from 'react'
import type { Follow } from './useFollow'
import type { RevealHow } from './useThreadWindow'

export interface MessageReveal {
  reading(ids: readonly string[]): string | undefined
  reveal(id: string): void
}

const bySession = new Map<string, MessageReveal>()

export const messageReveal = (sessionId: string): MessageReveal | undefined => bySession.get(sessionId)

function readingId(el: HTMLElement, ids: readonly string[]): string | undefined {
  const edge = el.getBoundingClientRect().top + 8
  let at: string | undefined
  for (const id of ids) {
    const row = el.querySelector(`[data-turn-id="${CSS.escape(id)}"]`)
    if (row && row.getBoundingClientRect().top > edge) break
    at = id
  }
  return at ?? ids[0]
}

export function useMessageReveal(
  sessionId: string,
  scrollRef: React.RefObject<HTMLDivElement | null>,
  follow: Follow,
  revealItem: (id: string, how?: RevealHow) => void
): void {
  useEffect(() => {
    const handle: MessageReveal = {
      reading: (ids) => (follow.following() ? ids.at(-1) : readingId(scrollRef.current!, ids)),
      reveal: (id) => revealItem(id)
    }
    bySession.set(sessionId, handle)
    return () => {
      if (bySession.get(sessionId) === handle) bySession.delete(sessionId)
    }
  })
}
