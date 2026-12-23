// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { RefObject } from 'react'
import type { AgentEngine, McpCatalogEntry, McpConfigScope } from '@shared/protocol'
import { useT } from '../../i18n'
import { FilterField } from '../lib/FilterField'
import { trace } from '../lib/trace'
import { configFromEntry } from './mcp-form-config'
import { isComposing } from '../lib/keyboard'
import { onFilterEscape } from '../lib/overlay/escape'
import { McpAckSheet } from './McpAckSheet'
import { Button } from '../controls'

const api = window.api
const log = trace('mcp')

const MIN_SEARCH = 3
const SEARCH_DELAY_MS = 300
const ACK_ALL = '*'

export interface McpCatalogHandle {
  handleEscape(): boolean
}

interface Load {
  entries: McpCatalogEntry[]
  loading: boolean
  failed: boolean
}

function useRegistry(search: string): Load & { retry: () => void } {
  const [load, setLoad] = useState<Load>({ entries: [], loading: true, failed: false })
  const [attempt, setAttempt] = useState(0)
  const q = search.trim()
  useEffect(() => {
    let live = true
    const timer = setTimeout(
      () => {
        setLoad((l) => ({ ...l, loading: true, failed: false }))
        api.listMcpCatalog(q).then(
          (entries) => live && setLoad({ entries, loading: false, failed: false }),
          (err: unknown) => {
            log.error('catalog-fetch-failed', { q, error: String(err) })
            if (live) setLoad({ entries: [], loading: false, failed: true })
          }
        )
      },
      q.length >= MIN_SEARCH ? SEARCH_DELAY_MS : 0
    )
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [q, attempt])
  return { ...load, retry: () => setAttempt((n) => n + 1) }
}

export const McpCatalog = forwardRef<
  McpCatalogHandle,
  {
    projectId: string
    engine?: AgentEngine
    scope: McpConfigScope
    installedNames: Set<string>
    acked: RefObject<Set<string>>
    search: string
    onSearch: (v: string) => void
    onKeyedInstall: (e: McpCatalogEntry) => void
    onInstalled: (label: string, id: string) => void
    onInstallFailed: (label: string) => void
  }
>(function McpCatalog(
  { projectId, engine = 'claude', scope, installedNames, acked, search, onSearch, onKeyedInstall, onInstalled, onInstallFailed },
  ref
) {
  const registry = useRegistry(search)
  const [pendingAck, setPendingAck] = useState<McpCatalogEntry | null>(null)
  const [ackRemember, setAckRemember] = useState(false)
  const pendingRef = useRef<McpCatalogEntry | null>(null)
  const t = useT()
  pendingRef.current = pendingAck

  useImperativeHandle(ref, () => ({
    handleEscape() {
      if (pendingRef.current) {
        setPendingAck(null)
        return true
      }
      return false
    }
  }))

  const save = (e: McpCatalogEntry): Promise<void> =>
    engine === 'claude'
      ? api.saveMcpServer(projectId, { scope, name: e.key, config: configFromEntry(e) })
      : api.saveEngineMcpServer(engine, e.key, configFromEntry(e))

  const proceedInstall = (e: McpCatalogEntry): void => {
    log('catalog-install', { id: e.id, engine, keyed: e.needsInput })
    if (e.needsInput) return onKeyedInstall(e)
    save(e).then(
      () => onInstalled(e.name, e.key),
      (err: unknown) => {
        log.error('catalog-install-failed', { id: e.id, error: String(err) })
        onInstallFailed(e.name)
      }
    )
  }

  const tryInstall = (e: McpCatalogEntry): void => {
    if (!acked.current.has(ACK_ALL) && !acked.current.has(e.id)) {
      setAckRemember(false)
      setPendingAck(e)
      return
    }
    proceedInstall(e)
  }

  const confirmAck = (): void => {
    const e = pendingAck
    if (!e) return
    acked.current.add(ackRemember ? ACK_ALL : e.id)
    setPendingAck(null)
    proceedInstall(e)
  }

  const shown = registry.entries.filter((e) => engine === 'claude' || e.transport !== 'sse')
  const searching = search.trim().length >= MIN_SEARCH

  const catCard = (e: McpCatalogEntry) => (
    <div className="mcp-cat-card" key={e.id}>
      <div className="mcp-cat-top">
        <span className="mcp-cat-name">{e.name}</span>
        <span className="mcp-type">{e.transport}</span>
      </div>
      <p className="mcp-cat-desc">{e.desc}</p>
      <div className="mcp-cat-foot">
        <a className="mcp-cat-src" href={e.link} target="_blank" rel="noreferrer" data-tip={`${e.id} ${e.version}`}>
          <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" />
          </svg>
          {e.publisher}
        </a>
        {installedNames.has(e.key) ? (
          <span className="mcp-cat-done">
            <svg fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path d="M20 6 9 17l-5-5" />
            </svg>
            {t('settings.plugins.installed')}
          </span>
        ) : (
          <Button variant="primary" className="mcp-cat-install" onClick={() => tryInstall(e)}>
            {e.needsInput && (
              <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M21 2l-2 2m-7.6 7.6a5 5 0 1 1-7 7 5 5 0 0 1 7-7zm0 0L15 8m0 0 3 3 3-3-3-3" />
              </svg>
            )}
            {t('settings.plugins.install.go')}
          </Button>
        )}
      </div>
    </div>
  )

  const body = (): React.ReactNode => {
    if (registry.failed)
      return (
        <div className="mcp-cat-empty" role="alert">
          {t('settings.mcp.cat.failed')}{' '}
          <Button small onClick={registry.retry}>
            {t('common.retry')}
          </Button>
        </div>
      )
    if (!shown.length)
      return <div className="mcp-cat-empty">{registry.loading ? t('common.loading') : t('settings.mcp.cat.noMatch')}</div>
    return <div className="mcp-cat-grid">{shown.map(catCard)}</div>
  }

  return (
    <>
      <FilterField
        icon
        className="mcp-search"
        placeholder={t('settings.mcp.cat.search')}
        autoFocus
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        onKeyDown={(e) => {
          if (isComposing(e)) return
          onFilterEscape(search, () => onSearch(''))(e)
          if (e.key === 'Enter') log('catalog-search', { q: search.trim(), matches: shown.length })
        }}
      />

      <section className="mcp-cat-sec" aria-busy={registry.loading}>
        <div className="mcp-cat-sec-h">
          <svg className="mcp-pin" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2l2.9 6.3 6.9.7-5.1 4.6 1.4 6.8L12 17.8 5.9 20.4l1.4-6.8L2.2 9l6.9-.7z" />
          </svg>
          {searching ? t('settings.mcp.cat.registry') : t('settings.mcp.cat.featured')}
        </div>
        {body()}
      </section>

      {pendingAck && (
        <McpAckSheet
          name={pendingAck.name}
          publisher={pendingAck.publisher}
          remember={ackRemember}
          onRemember={setAckRemember}
          onCancel={() => setPendingAck(null)}
          onInstall={confirmAck}
        />
      )}
    </>
  )
})
