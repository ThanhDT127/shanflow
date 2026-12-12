// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { AgentEngine, McpRoster, McpServerView } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { richT } from '../../i18n/rich'
import { sessionEngineOf } from '../../store/context-window'
import { Plus } from '../icons'
import { Dot, FactGap } from '../lib/FactDot'
import {
  BROWSE_CHATGPT_APPS,
  CONNECTORS,
  GROUPS,
  PROJECT_FILE,
  checkedAgo,
  connectorsAbsentWhy,
  connectorsActHere,
  everywhereReach,
  type ConnectorKind,
  type McpGroup
} from './mcp-list-copy'
import { McpServerRow } from './McpServerRow'
import { McpMoveNotice } from './McpMoveNotice'
import type { Freshness } from './McpServerState'
import { useMcpRoster, type McpRosterState } from './useMcpRoster'
import { Button } from '../controls'

function FreshLine({ roster, sessionTitle }: { roster: McpRosterState; sessionTitle: string | undefined }) {
  const freshness = roster.roster?.freshness
  const t = useT()
  const again = (label: string) => (
    <button type="button" className="mcp-again" disabled={roster.reading} onClick={() => void roster.read()}>
      {roster.reading ? t('settings.mcp.fresh.checking') : label}
    </button>
  )
  return (
    <div className={`mcp-fresh ${freshness ?? ''}`}>
      {freshness !== 'config-only' && <span className="fm" />}
      {freshness === 'live' && (
        <span>{richT(t, 'settings.mcp.fresh.live', { session: <b>{sessionTitle ?? t('settings.mcp.fresh.thisSession')}</b> })}</span>
      )}
      {freshness === 'roster-handle' && (
        <>
          <span>
            {t('settings.mcp.fresh.checked', { ago: checkedAgo(roster.readAt, Date.now()) })}
            <FactGap />
            <Dot />{' '}
          </span>
          {again(t('settings.signIn.checkAgain'))}
        </>
      )}
      {freshness === 'config-only' && (
        <>
          <span>{t('settings.mcp.fresh.configOnly')}</span>
          {again(t('settings.mcp.fresh.checkNow'))}
        </>
      )}
    </div>
  )
}

function Intro({ engine }: { engine: AgentEngine }) {
  const t = useT()
  if (engine === 'codex') return <p className="mcp-intro">{t('settings.mcp.codexIntro')}</p>
  return <p className="mcp-intro">{richT(t, 'settings.mcp.claudeIntro', { agent: <b>{t('settings.mcp.agent')}</b> })}</p>
}

function Reach({ everywhere }: { everywhere: string | undefined }) {
  const t = useT()
  return <p className="mcp-reach">{everywhere ?? richT(t, 'settings.mcp.reach', { claude: <code>claude</code> })}</p>
}

function ConnectorsNote({
  kind,
  why,
  rows,
  onAppSettings
}: {
  kind: ConnectorKind
  why: McpRoster['connectors']
  rows: number
  onAppSettings: () => void
}) {
  const t = useT()
  const link = (label: string) => (
    <button type="button" className="mcp-lnk" onClick={onAppSettings}>
      {label}
    </button>
  )
  if (why === 'off')
    return (
      <p className="mcp-grp-empty">
        {t('settings.mcp.connectorsOff')} {link(t('settings.mcp.turnOnInApp'))}
      </p>
    )
  if (why) return <p className="mcp-grp-empty">{connectorsAbsentWhy(kind, why)}</p>
  if (connectorsActHere(kind))
    return (
      <p className="mcp-grp-foot">
        <a className="mcp-lnk" href={BROWSE_CHATGPT_APPS.url} target="_blank" rel="noreferrer">
          {BROWSE_CHATGPT_APPS.label}
        </a>
      </p>
    )
  return rows ? (
    <p className="mcp-grp-foot">
      {richT(t, 'settings.mcp.connectorsFoot', { link: link(t('settings.mcp.turnOffInApp')) })}
    </p>
  ) : null
}

const groupsOf = (kind: ConnectorKind | null): McpGroup[] =>
  kind ? [...GROUPS, { source: 'connector', title: CONNECTORS[kind].title }] : GROUPS

const hidesEmpty = (source: McpGroup['source'], why: McpRoster['connectors'], kind: ConnectorKind | null): boolean =>
  source !== 'project' && !why && !(source === 'connector' && connectorsActHere(kind))

function chromeOf(read: McpRoster | null, sessionEngine: AgentEngine) {
  const engine: AgentEngine = read?.engine ?? sessionEngine
  const claudeUnread = !read && engine === 'claude'
  return {
    engine,
    canAdd: read ? read.capabilities.addServer : claudeUnread,
    moveNotice: read ? read.capabilities.disableTiers.includes('project') : claudeUnread,
    reach: !!read || claudeUnread
  }
}

function AddFoot({ onAdd, onBrowse }: { onAdd: () => void; onBrowse: () => void }) {
  const t = useT()
  return (
    <div className="mcp-list-foot">
      <Button variant="primary" className="mcp-browse" onClick={onBrowse}>
        <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        {t('settings.mcp.browseCatalog')}
      </Button>
      <Button className="mcp-add" onClick={onAdd}>
        <Plus />
        {t('settings.mcp.addManually')}
      </Button>
    </div>
  )
}

export function McpServerList({
  projectId,
  sessionId,
  focus,
  onAdd,
  onBrowse,
  onEdit,
  onAppSettings
}: {
  projectId: string
  sessionId?: string | undefined
  focus?: string | undefined
  onAdd: () => void
  onBrowse: () => void
  onEdit: (row: McpServerView) => void
  onAppSettings: () => void
}) {
  const roster = useMcpRoster(projectId, sessionId)
  const sessionTitle = useStore((s) => s.sessions.find((x) => x.id === sessionId)?.title)
  const sessionEngine = useStore((s) => sessionEngineOf(s, sessionId ?? null))
  const [focused, setFocused] = useState<string | undefined>(focus)
  const read = roster.roster
  const t = useT()

  useEffect(() => {
    if (!read || !focused) return
    document.querySelector(`.mcp-row[data-name="${CSS.escape(focused)}"]`)?.scrollIntoView({ block: 'center' })
    const timer = setTimeout(() => setFocused(undefined), 1600)
    return () => clearTimeout(timer)
  }, [read])

  const freshness: Freshness = read?.freshness ?? 'config-only'
  const servers = (read?.servers ?? []).filter((s) => s.source !== 'agent')
  const kind = read?.capabilities.connectorKind ?? null
  const chrome = chromeOf(read, sessionEngine)

  const group = ({ source, title, gloss }: McpGroup, shown: McpRoster) => {
    const rows = servers.filter((s) => s.source === source)
    const connectors = source === 'connector' ? shown.connectors : undefined
    if (rows.length === 0 && hidesEmpty(source, connectors, kind)) return null
    return (
      <section className="mcp-group" key={source}>
        <div className="mcp-grp-h">
          <b>{title}</b>
          {gloss && (
            <span>
              {gloss}
              {source === 'project' && (
                <>
                  {' '}
                  <code>{PROJECT_FILE[shown.engine]}</code>
                </>
              )}
            </span>
          )}
        </div>
        {source === 'project' && rows.length === 0 && <p className="mcp-grp-empty">{t('settings.mcp.noProjectServers')}</p>}
        {rows.length > 0 && (
          <ul className="mcp-rows">
            {rows.map((row) => (
              <McpServerRow
                key={`${row.engineSource}:${row.name}`}
                row={row}
                l={roster.rowLocal(row)}
                read={shown}
                roster={roster}
                onEdit={onEdit}
                focused={row.name === focused}
              />
            ))}
          </ul>
        )}
        {source === 'connector' && kind && (
          <ConnectorsNote kind={kind} why={connectors} rows={rows.length} onAppSettings={onAppSettings} />
        )}
      </section>
    )
  }

  return (
    <div className={`mcp-list fresh-${freshness}`}>
      {chrome.moveNotice && <McpMoveNotice projectId={projectId} />}
      <Intro engine={chrome.engine} />
      {read && <FreshLine roster={roster} sessionTitle={sessionTitle} />}
      {chrome.reach && <Reach everywhere={read ? everywhereReach(read) : undefined} />}
      {!read && <div className="mcp-cat-empty">{roster.readFailed ? t('settings.mcp.readFailed') : t('settings.mcp.reading')}</div>}
      {read && groupsOf(kind).map((g) => group(g, read))}
      {chrome.canAdd && <AddFoot onAdd={onAdd} onBrowse={onBrowse} />}
    </div>
  )
}
