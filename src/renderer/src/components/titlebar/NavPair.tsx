// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../store'
import { canStepPlace, stepPlace } from '../../place-nav'
import { keyTip } from '../lib/chords'
import { useT } from '../../i18n'

const Chevron = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

export function NavPair() {
  const back = useStore((s) => canStepPlace(s, -1))
  const forward = useStore((s) => canStepPlace(s, 1))
  const t = useT()
  return (
    <span className="tb-nav">
      <button
        className="tb-btn"
        aria-label={t('common.back')}
        data-tip={t('common.back')}
        {...keyTip('browserBack')}
        disabled={!back}
        onClick={() => stepPlace(useStore.getState(), -1)}
      >
        <Chevron d="m15 5.25-6.75 6.75 6.75 6.75" />
      </button>
      <button
        className="tb-btn"
        aria-label={t('chrome.nav.forward')}
        data-tip={t('chrome.nav.forward')}
        {...keyTip('browserForward')}
        disabled={!forward}
        onClick={() => stepPlace(useStore.getState(), 1)}
      >
        <Chevron d="m9 5.25 6.75 6.75-6.75 6.75" />
      </button>
    </span>
  )
}
