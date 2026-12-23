// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { State } from './types'

type ShownState = Pick<State, 'view' | 'activeId'>

export const shownSessionId = (s: ShownState): string | null =>
  !document.hidden && s.view === 'session' ? s.activeId : null

export function bindShownSession(store: {
  getState(): ShownState
  subscribe(fn: (s: ShownState) => void): () => void
}): void {
  let told: string | null | undefined
  const tell = (): void => {
    const shown = shownSessionId(store.getState())
    if (shown === told) return
    told = shown
    void window.api.setShownSession(shown)
  }
  tell()
  store.subscribe(tell)
  document.addEventListener('visibilitychange', tell)
}
