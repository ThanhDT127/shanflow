// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef } from 'react'
import { useT } from '../../i18n'
import { onEscape } from '../lib/overlay/escape'
import { richT } from '../../i18n/rich'
import { useConfirmKeys } from '../lib/overlay/useConfirmKeys'
import { Button } from '../controls'

export function McpAckSheet({
  name,
  publisher,
  remember,
  onRemember,
  onCancel,
  onInstall
}: {
  name: string
  publisher: string
  remember: boolean
  onRemember: (on: boolean) => void
  onCancel: () => void
  onInstall: () => void
}): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null)
  useConfirmKeys(ref, true)
  const t = useT()
  return (
    <div ref={ref} className="mcp-ack" role="alertdialog" aria-modal="true" aria-label={t('settings.mcp.ack.title', { name })} onKeyDown={onEscape(onCancel)}>
      <div className="mcp-ack-card">
        <div className="mcp-ack-icon">
          <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
            <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h16.9a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
            <path d="M12 9v4M12 17h.01" />
          </svg>
        </div>
        <h2>{t('settings.mcp.ack.title', { name })}</h2>
        <p>{richT(t, 'settings.mcp.ack.body', { publisher: <b>{publisher}</b> })}</p>
        <label className="mcp-ack-check">
          <input type="checkbox" checked={remember} onChange={(e) => onRemember(e.target.checked)} />
          {t('settings.mcp.ack.remember')}
        </label>
        <div className="mcp-ack-foot">
          <Button autoFocus onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={onInstall}>
            {t('settings.mcp.ack.install')}
          </Button>
        </div>
      </div>
    </div>
  )
}
