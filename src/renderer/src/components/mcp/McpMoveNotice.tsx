// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import { useT, type T } from '../../i18n'
import { richT } from '../../i18n/rich'
import { Button } from '../controls'

const api = window.api

const list = (t: T, names: string[]): string =>
  names.length === 1 ? names[0]! : t('settings.plugins.and', { list: names.slice(0, -1).join(', '), last: names[names.length - 1]! })

export function McpMoveNotice({ projectId }: { projectId: string }) {
  const [names, setNames] = useState<string[]>([])
  const t = useT()

  useEffect(() => {
    api.mcpMoveNotice(projectId).then(setNames)
  }, [projectId])

  if (names.length === 0) return null
  const dismiss = (): void => {
    setNames([])
    void api.dismissMcpMoveNotice(projectId)
  }
  return (
    <div className="mcp-notice" role="status">
      <svg viewBox="0 0 16 16" fill="none" strokeWidth="1.5" stroke="currentColor">
        <path d="M2.5 5.5h9M9 2.5l3 3-3 3M13.5 10.5h-9M7 7.5l-3 3 3 3" />
      </svg>
      <div>
        <b>{t('settings.mcp.moved.title')}</b>
        {richT(
          t,
          'settings.mcp.moved.body',
          { file: <code>.mcp-overrides.json</code>, claude: <code>claude</code> },
          { count: names.length, names: list(t, names) }
        )}
      </div>
      <Button small onClick={dismiss}>
        {t('settings.mcp.gotIt')}
      </Button>
    </div>
  )
}
