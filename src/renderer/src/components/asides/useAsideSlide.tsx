// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { useStore } from '../../store'
import type { Aside, AsidePage } from '../../store/types'
import { useListToggle } from '../lib/placement/ListToggle'
import type { ListStop } from '../lib/placement/ListStop'
import { PlusGlyph } from './asideGlyphs'
import { AsideList } from './AsideList'
import { useT } from '../../i18n'

export function AsideNav({ sessionId, list, from }: { sessionId: string; list: Aside[]; from: string | undefined }): React.JSX.Element {
  const openNewAside = useStore((s) => s.openNewAside)
  const t = useT()
  return (
    <>
      <AsideList sessionId={sessionId} list={list} from={from} />
      <button type="button" className="ax-new" onClick={openNewAside}>
        <PlusGlyph />
        {t('thread.aside.new')}
      </button>
    </>
  )
}

export function useAsideSlide(sessionId: string, list: Aside[], page: AsidePage | false, stop: ListStop): { toggle: ReactNode; slide: ReactNode; cover: boolean } {
  const from = page && page.at === 'aside' ? page.id : undefined
  const lt = useListToggle({
    itemKey: page ? (from ?? page.at) : null,
    beside: stop.beside,
    onColumn: stop.wide ? stop.toggle : undefined,
    list: {
      items: '.a-row, .ax-new',
      current: '.a-row.cur',
      width: stop.list,
      body: () => <AsideNav sessionId={sessionId} list={list} from={from} />,
    },
  })
  return page ? lt : { toggle: undefined, slide: undefined, cover: false }
}
