// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { ArrowUp, Chat, ChevronDown, Image } from '../../icons'
import { keyTip } from '../../lib/chords'
import type { Sticky } from '../hooks/useStickyTurn'
import { useT } from '../../../i18n'

export function TurnSticky({
  sticky,
  show,
  onJump
}: {
  sticky: Pick<Sticky, 'stickyLabel' | 'stickyFull' | 'stickyExpanded' | 'toggleExpand'>
  show: boolean
  onJump: () => void
}) {
  const t = useT()
  const { stickyLabel: label, stickyFull: fullText, stickyExpanded: expanded, toggleExpand: onToggleExpand } = sticky
  const noExpand = fullText === ''
  return (
    <div
      className={`turn-sticky${show ? ' show' : ''}${expanded ? ' expanded' : ''}${
        noExpand ? ' no-expand' : ''
      }`}
      aria-hidden={!show}
    >
      <button
        className="ts-bar"
        onClick={noExpand ? onJump : onToggleExpand}
        tabIndex={show ? 0 : -1}
        data-tip={t(noExpand ? 'thread.sticky.jump' : 'thread.sticky.showFull')}
        aria-label={t(noExpand ? 'thread.sticky.jumpLabel' : 'thread.sticky.showFullLabel', { text: label.text })}
        aria-expanded={noExpand ? undefined : expanded}
        aria-controls={noExpand ? undefined : 'turn-sticky-full'}
      >
        <Chat className="ts-q" />
        {label.imgs > 0 && (
          <span className="ts-imgs">
            <Image />
            {label.imgs > 1 ? label.imgs : ''}
          </span>
        )}
        <span className={`ts-text${label.muted ? ' muted' : ''}`}>{label.text}</span>
        {!noExpand && <ChevronDown className="ts-chev" />}
      </button>
      <div className="ts-full" id="turn-sticky-full">
        <div className="ts-full-text">{fullText}</div>
        <button className="ts-jump" data-tip={t('thread.sticky.jump')} {...keyTip('jumpPrompt')} onClick={onJump}>
          <ArrowUp /> {t('thread.sticky.jump')}
        </button>
      </div>
    </div>
  )
}
