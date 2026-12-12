// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ToolScope } from '@shared/protocol'
import { ToolWindowFrame } from '../ToolWindowFrame'
import { BrowserWindowView } from './BrowserWindowView'
import { useT } from '../../i18n'

export function BrowserWindowApp({ scope }: { scope: ToolScope | null }): React.JSX.Element {
  const t = useT()
  if (!scope) {
    return (
      <ToolWindowFrame tool="browser" scope={null} offered={['dock', 'full']}>
        <div className="tw-empty">{t('files.browser.title')}</div>
      </ToolWindowFrame>
    )
  }
  return <BrowserWindowView key={scope.sessionId} sessionId={scope.sessionId} />
}
