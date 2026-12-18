// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import type { BrowserPage } from '@shared/protocol'
import { useListToggle } from '../lib/placement/ListToggle'
import type { ListStop } from '../lib/placement/ListLayout'
import { PageList } from './PageList'

export type BrowserListMode = 'narrow' | 'beside' | 'hidden'

export const brwClass = (cover: boolean, page: unknown): string => (cover ? 'brw brw-cover' : page ? 'brw brw-hole' : 'brw')

export interface BrowserListOf {
  sessionId: string
  pages: BrowserPage[]
  selected: string | null
}

export function useBrowserListToggle(
  stop: Pick<ListStop, 'toggle' | 'list'>,
  mode: BrowserListMode,
  itemKey: unknown,
  of: BrowserListOf | null
): { toggle: ReactNode; slide: ReactNode; cover: boolean } {
  return useListToggle({
    itemKey,
    beside: mode === 'beside',
    onColumn: mode === 'narrow' ? undefined : stop.toggle,
    list: {
      items: '.pl-row:not(.run)',
      current: '.pl-row.on',
      width: stop.list,
      body: () => of && <PageList sessionId={of.sessionId} pages={of.pages} selected={of.selected} />
    }
  })
}
