// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BrowserPage } from '@shared/protocol'
import { useStore } from '../state/bound'
import { heldTip } from '../heldTip'
import { AnnotateGlyph } from './annotIcons'
import { ESC, ownKeyTip } from '../../lib/keyHint'
import { useT } from '../../../i18n'

export function AnnotateButton({ page }: { page: BrowserPage }): React.JSX.Element {
  const t = useT()
  const armed = useStore((s) => s.browserAnnot?.pageId === page.id)
  const count = useStore((s) => s.browserMarks[page.sessionId]?.length ?? 0)
  const held = useStore((s) => heldTip(s, page))
  const noDocument = page.shows.kind !== 'page' || !page.url
  const tip = held ?? (armed ? t('common.done') : t('files.annotate.button'))
  const toggle = (): void => {
    const s = useStore.getState()
    if (armed) s.disarmAnnotate()
    else if (!held) void s.armAnnotate(page.id)
  }
  return (
    <button
      className={`ico-btn bw-an${armed ? ' on' : ''}`}
      data-tip={tip}
      {...(armed && !held ? ownKeyTip(ESC) : {})}
      aria-label={t('files.annotate.button')}
      aria-pressed={armed}
      aria-disabled={held ? true : undefined}
      disabled={noDocument && !armed}
      onClick={toggle}
    >
      <AnnotateGlyph />
      {count > 0 && !armed && <span className="an-count">{count}</span>}
    </button>
  )
}
