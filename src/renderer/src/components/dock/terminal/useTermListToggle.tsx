// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { useStore } from '../../../store'
import { isShell, termShown } from '../../../store/term-items'
import { useListToggle } from '../../lib/placement/ListToggle'
import { toggleListOff, type WidePlacement } from '../../lib/placement/listOff'
import { toolListWidth } from '../../lib/placement/widths'
import { focusHost } from './termHosts'
import { TermListBody } from './TermListBody'

function focusShell(): void {
  const shown = termShown(useStore.getState())
  requestAnimationFrame(() => {
    if (shown && isShell(shown)) focusHost(shown.terminalId)
    else document.querySelector<HTMLElement>('.term-detail [data-list-toggle]')?.focus()
  })
}

export type TermListMode = 'narrow' | 'beside' | 'hidden'

export function useTermListToggle(placement: WidePlacement, itemKey: unknown, mode: TermListMode): { toggle: ReactNode; slide: ReactNode; cover: boolean } {
  return useListToggle({
    itemKey,
    beside: mode === 'beside',
    onColumn: mode !== 'narrow' ? () => toggleListOff('terminal', placement) : undefined,
    list: {
      items: '.term-row, .srun-row',
      current: '[aria-current]',
      width: toolListWidth('terminal'),
      body: () => <TermListBody />,
      afterPick: focusShell,
    },
  })
}
