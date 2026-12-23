// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { AgentEngine, McpConfigScope } from '@shared/protocol'
import { useT } from '../../i18n'
import { richT } from '../../i18n/rich'
import { WHO } from './mcp-form-config'
import { McpRemoveSheet } from './McpRemoveSheet'
import { Button } from '../controls'

const ENV_REF = '${NAME}'

export function McpScopeField({
  scope,
  fixed,
  onChange
}: {
  scope: McpConfigScope
  fixed: boolean
  onChange: (scope: McpConfigScope) => void
}) {
  const t = useT()
  return (
    <div className="mcp-field">
      <span className="mcp-flabel">{t('settings.mcp.form.who')}</span>
      {fixed ? (
        WHO.filter(([value]) => value === scope).map(([value, label, gloss]) => (
          <div className="mcp-fixed-scope" key={value}>
            {t(label)}
            <span>{t(gloss)}</span>
          </div>
        ))
      ) : (
        <div className="mcp-scopes" role="radiogroup" aria-label={t('settings.mcp.form.who')}>
          {WHO.map(([value, label, gloss]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={scope === value}
              className={`mcp-scope-opt${scope === value ? ' on' : ''}`}
              onClick={() => onChange(value)}
            >
              <span className="rd" />
              <span>
                {t(label)}
                <span className="g">{t(gloss)}</span>
              </span>
            </button>
          ))}
        </div>
      )}
      {scope === 'project' && (
        <div className="mcp-guardrail" role="note">
          <svg viewBox="0 0 16 16" fill="none" strokeWidth="1.5" stroke="currentColor">
            <rect x="2.5" y="6.5" width="11" height="7" rx="1.5" />
            <path d="M5 6.5V5a3 3 0 016 0v1.5" />
          </svg>
          <p>
            <b>{t('settings.mcp.form.secretsHead')}</b>{' '}
            {richT(t, 'settings.mcp.form.secretsBody', { name: <b>{ENV_REF}</b>, file: <code>.mcp.json</code> })}
          </p>
        </div>
      )}
    </div>
  )
}

export function EngineScopeField({ engine }: { engine: AgentEngine }) {
  const t = useT()
  return (
    <div className="mcp-field">
      <span className="mcp-flabel">{t('settings.mcp.form.who')}</span>
      <div className="mcp-fixed-scope">
        {t('settings.mcp.group.user')}
        <span>{t(engine === 'codex' ? 'settings.mcp.form.codexScope' : 'settings.mcp.form.agyScope')}</span>
      </div>
    </div>
  )
}

export function McpFormRemove({
  name,
  scope,
  engine,
  onRemove
}: {
  name: string
  scope: McpConfigScope
  engine: AgentEngine
  onRemove: () => Promise<void>
}) {
  const [confirming, setConfirming] = useState(false)
  const [failed, setFailed] = useState(false)
  const t = useT()
  const remove = (): void => {
    setFailed(false)
    onRemove().catch(() => setFailed(true))
  }
  return (
    <>
      {failed && (
        <span className="mcp-bad" role="alert">
          {t('settings.mcp.form.removeFailed')}
        </span>
      )}
      <Button variant="danger" className="mcp-rm" onClick={() => setConfirming(true)}>
        {t('settings.project.remove.button')}
      </Button>
      {confirming && (
        <McpRemoveSheet name={name} scope={scope} engine={engine} onRemove={remove} onClose={() => setConfirming(false)} />
      )}
    </>
  )
}
