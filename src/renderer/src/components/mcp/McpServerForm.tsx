// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import type { AgentEngine, McpConfigScope, McpServerConfig } from '@shared/protocol'
import { getT, useT } from '../../i18n'
import { Close, Plus, Warn } from '../icons'
import { richT } from '../../i18n/rich'
import { isCmdOrCtrl, isComposing } from '../lib/keyboard'
import { type FormSeed, type FormValues, type Transport, TRANSPORT_HINT, buildConfig, canSubmit } from './mcp-form-config'
import { EngineScopeField, McpFormRemove, McpScopeField } from './McpFormScope'
import { Button } from '../controls'

const saveError = (e: unknown): string =>
  getT()('settings.mcp.form.saveFailed', {
    error: String(e instanceof Error ? e.message : e).replace(/^Error invoking remote method '[^']*': (Error: )?/, '')
  })

const TOOL_NAME = 'mcp__<name>__<tool>'

const TRANSPORTS: Record<'claude' | 'engine', Transport[]> = { claude: ['stdio', 'sse', 'http'], engine: ['stdio', 'http'] }

export interface McpServerFormHandle {
  handleEscape(): boolean
}

export const McpServerForm = forwardRef<
  McpServerFormHandle,
  {
    initial: FormSeed
    engine?: AgentEngine
    submitLabel: string
    onSave: (name: string, config: McpServerConfig, scope: McpConfigScope) => Promise<void>
    onCancel: () => void
    onRemove?: (() => Promise<void>) | undefined
  }
>(function McpServerForm({ initial, engine = 'claude', submitLabel, onSave, onCancel, onRemove }, ref) {
  const own = engine !== 'claude'
  const [name, setName] = useState(initial.name)
  const [scope, setScope] = useState<McpConfigScope>(initial.scope)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [transport, setTransport] = useState<Transport>(initial.transport)
  const [command, setCommand] = useState(initial.command)
  const [args, setArgs] = useState(initial.args)
  const [url, setUrl] = useState(initial.url)
  const [description, setDescription] = useState(initial.description)
  const [envRows, setEnvRows] = useState(initial.envRows)
  const t = useT()

  const values: FormValues = { transport, command, args, url, description, envRows }
  const canSave = canSubmit(name, values)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const [opened] = useState(() => JSON.stringify([name, scope, values]))
  const dirty = JSON.stringify([name, scope, values]) !== opened

  useImperativeHandle(ref, () => ({
    handleEscape: () => {
      if (!dirty) return false
      cancelRef.current!.focus()
      return true
    }
  }))

  const submit = (): void => {
    if (!canSave || saving) return
    setSaving(true)
    setError(null)
    onSave(name.trim(), buildConfig(values), scope).catch((e: unknown) => {
      setError(saveError(e))
      setSaving(false)
    })
  }

  return (
    <form
      className="mcp-form-mode"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' || !isCmdOrCtrl(e) || isComposing(e)) return
        e.preventDefault()
        submit()
      }}
    >
      <div className="mcp-field">
        <label className="mcp-flabel" htmlFor="mcpName">
          {t('settings.mcp.form.name')}
        </label>
        <div className="mcp-input mono">
          <input
            id="mcpName"
            autoFocus
            type="text"
            placeholder={t('settings.mcp.form.namePlaceholder')}
            autoComplete="off"
            spellCheck={false}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="mcp-fhint">
          {richT(t, 'settings.mcp.form.nameHint', { pattern: <code>{TOOL_NAME}</code> })}
        </div>
      </div>

      {!own && (
        <div className="mcp-field">
          <label className="mcp-flabel" htmlFor="mcpDesc">
            {t('settings.mcp.form.description')} <span className="mcp-foptional">{t('settings.mcp.form.optional')}</span>
          </label>
          <div className="mcp-input">
            <textarea
              id="mcpDesc"
              rows={2}
              placeholder={t('settings.mcp.form.descriptionPlaceholder')}
              autoComplete="off"
              spellCheck={false}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>
      )}

      <div className="mcp-field">
        <label className="mcp-flabel">{t('settings.mcp.form.transport')}</label>
        <div className="seg mcp-seg" role="group" aria-label={t('settings.mcp.form.transport')}>
          {TRANSPORTS[own ? 'engine' : 'claude'].map((tr) => (
            <button
              key={tr}
              type="button"
              className={transport === tr ? 'active' : ''}
              onClick={() => setTransport(tr)}
            >
              {tr === 'stdio' ? 'stdio' : tr.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="mcp-fhint">{TRANSPORT_HINT[transport]}</div>
      </div>

      {transport === 'stdio' ? (
        <>
          <div className="mcp-field">
            <label className="mcp-flabel" htmlFor="mcpCmd">
              {t('settings.mcp.form.command')}
            </label>
            <div className="mcp-input mono">
              <input
                id="mcpCmd"
                type="text"
                placeholder="npx"
                autoComplete="off"
                spellCheck={false}
                value={command}
                onChange={(e) => setCommand(e.target.value)}
              />
            </div>
          </div>
          <div className="mcp-field">
            <label className="mcp-flabel" htmlFor="mcpArgs">
              {t('settings.mcp.form.args')}
            </label>
            <div className="mcp-input mono">
              <input
                id="mcpArgs"
                type="text"
                placeholder="-y @modelcontextprotocol/server-filesystem ./"
                autoComplete="off"
                spellCheck={false}
                value={args}
                onChange={(e) => setArgs(e.target.value)}
              />
            </div>
          </div>
        </>
      ) : (
        <div className="mcp-field">
          <label className="mcp-flabel" htmlFor="mcpUrl">
            {t('settings.mcp.form.url')}
          </label>
          <div className="mcp-input mono">
            <input
              id="mcpUrl"
              type="text"
              placeholder="https://mcp.example.com/sse"
              autoComplete="off"
              spellCheck={false}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
        </div>
      )}

      <div className="mcp-field">
        <label className="mcp-flabel">
          {t(transport === 'stdio' ? 'settings.mcp.form.env' : 'settings.mcp.form.headers')}
        </label>
        <div className="mcp-env">
          {envRows.map((r, i) => (
            <div className="mcp-env-row" key={i}>
              <div className="mcp-input mono">
                <input
                  type="text"
                  placeholder="KEY"
                  autoComplete="off"
                  spellCheck={false}
                  value={r.key}
                  onChange={(e) =>
                    setEnvRows((rows) =>
                      rows.map((x, j) => (j === i ? { ...x, key: e.target.value } : x))
                    )
                  }
                />
              </div>
              <span className="mcp-env-eq">=</span>
              <div className="mcp-input mono">
                <input
                  type="text"
                  placeholder={t('settings.mcp.form.value')}
                  autoComplete="off"
                  spellCheck={false}
                  value={r.value}
                  onChange={(e) =>
                    setEnvRows((rows) =>
                      rows.map((x, j) => (j === i ? { ...x, value: e.target.value } : x))
                    )
                  }
                />
              </div>
              <button
                type="button"
                className="mcp-icon-btn"
                aria-label={t('settings.mcp.form.removeVar')}
                data-tip={t('settings.mcp.form.removeVar')}
                onClick={() => setEnvRows((rows) => rows.filter((_, j) => j !== i))}
              >
                <Close />
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="mcp-env-add"
          onClick={() => setEnvRows((rows) => [...rows, { key: '', value: '' }])}
        >
          <Plus />
          {t(transport === 'stdio' ? 'settings.mcp.form.addVar' : 'settings.mcp.form.addHeader')}
        </button>
      </div>

      {own ? <EngineScopeField engine={engine} /> : <McpScopeField scope={scope} fixed={!!initial.editing} onChange={setScope} />}

      {error && (
        <div className="mcp-warn" role="alert">
          <Warn />
          <div>{error}</div>
        </div>
      )}

      <div className="mcp-form-foot">
        <Button variant="primary" submit disabled={!canSave || saving}>
          {saving ? t('settings.mcp.form.saving') : submitLabel}
        </Button>
        <Button ref={cancelRef} onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        {onRemove && initial.editing ? (
          <McpFormRemove name={initial.editing} scope={initial.scope} engine={engine} onRemove={onRemove} />
        ) : (
          !own && <span className="mcp-fhint">{t('settings.mcp.form.addingApproved')}</span>
        )}
      </div>
    </form>
  )
})
