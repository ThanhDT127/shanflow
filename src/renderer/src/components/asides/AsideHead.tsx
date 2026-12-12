// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { useStore } from '../../store'
import type { Aside } from '../../store/types'
import { keyTip } from '../lib/chords'
import { LockGlyph, PlusGlyph } from './asideGlyphs'
import { AsideName } from './AsideName'
import { useT } from '../../i18n'

function ReadOnly() {
  const t = useT()
  return (
    <span className="ro" data-tip={t('thread.aside.readOnlyTip')}>
      <LockGlyph />
      {t('thread.start.readOnly')}
    </span>
  )
}

export interface AsideHeadParts {
  title: ReactNode
  meta: ReactNode
  actions: ReactNode
  onBack: (() => void) | undefined
}

export function useAsideHead(inAside: boolean, aside: Aside | undefined): AsideHeadParts {
  const t = useT()
  const openNewAside = useStore((s) => s.openNewAside)
  const showAsideList = useStore((s) => s.showAsideList)
  const title = inAside ? (
    <span className="ax-title q">{aside ? <AsideName aside={aside} /> : t('thread.aside.new')}</span>
  ) : (
    <span className="ax-title nm" data-tip={t('thread.aside.sideChats')} {...keyTip('asides')}>
      {t('thread.aside.sideChats')}
    </span>
  )
  const actions = (!inAside || aside) && (
    <button type="button" className="ico-btn new" aria-label={t('thread.aside.new')} data-tip={t('thread.aside.new')} {...keyTip('newInPanel')} onClick={openNewAside}>
      <PlusGlyph />
    </button>
  )
  return { title, meta: inAside ? undefined : <ReadOnly />, actions, onBack: inAside ? showAsideList : undefined }
}
