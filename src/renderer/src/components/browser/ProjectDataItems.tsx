// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { BrowserPage } from '@shared/protocol'
import { browserHost, useStore } from './state/bound'
import { useT } from '../../i18n'

export function ProjectDataItems({
  page,
  act
}: {
  page: BrowserPage
  act: (fn: () => void) => () => void
}): React.JSX.Element | null {
  const t = useT()
  const projectId = useStore((s) => s.sessions.find((x) => x.id === page.sessionId)?.projectId)
  const clearData = useStore((s) => s.clearBrowserData)
  const [armed, setArmed] = useState(false)
  if (!projectId) return null
  return (
    <>
      <button className="mi" role="menuitem" onClick={armed ? act(() => clearData(projectId)) : () => setArmed(true)}>
        {armed ? t('files.browser.data.confirm') : t('files.browser.data.clear')}
      </button>
      <button
        className="mi"
        role="menuitem"
        onClick={act(() => browserHost().projectSettings(projectId))}
      >
        {t('files.browser.data.settings')}
      </button>
    </>
  )
}
