// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../store'
import { parentOf } from '../../store/nesting'
import { trace } from '../lib/trace'
import { useT } from '../../i18n'

const log = trace('app')

export function ParentCrumb() {
  const parent = useStore((s) => {
    const child = s.view === 'session' ? s.sessions.find((x) => x.id === s.activeId) : undefined
    return child && parentOf(s.sessions, child)
  })
  const openSession = useStore((s) => s.openSession)
  const t = useT()
  if (!parent) return null
  return (
    <>
      <button
        type="button"
        className="tb-parent no-drag"
        data-tip={t('chrome.nav.openParent')}
        onClick={() => {
          log('open-parent', { sessionId: parent.id })
          void openSession(parent.id)
        }}
      >
        {parent.title}
      </button>
      <span className="tb-sep" aria-hidden="true">
        /
      </span>
    </>
  )
}
