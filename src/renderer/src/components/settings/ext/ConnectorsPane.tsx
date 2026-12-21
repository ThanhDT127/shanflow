// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { AgentEngine, McpRoster, McpServerView } from '@shared/protocol'
import { useT } from '../../../i18n'
import { useStore } from '../../../store'
import { Button, Switch } from '../../controls'
import { trace } from '../../lib/trace'
import { McpItem, type McpItemMode } from '../../mcp/McpItem'
import { BROWSE_CHATGPT_APPS, connectorsAbsentWhy } from '../../mcp/mcp-list-copy'
import { isOn } from '../../mcp/McpServerState'
import { useMcpRoster, type McpRosterState } from '../../mcp/useMcpRoster'
import { ExtFrame, tabCount, useExtEngine, type ExtPaneProps } from './ExtFrame'
import { ExtEmpty, ExtGroup, ExtHeadBox, ExtNote, ExtToolbar } from './ExtParts'
import { CheckAgain, RosterBody } from './McpPane'

const api = window.api
const log = trace('settings')

const CLAUDE_CONNECTORS_URL = 'https://claude.ai/settings/connectors'

const connectorRows = (read: McpRoster): McpServerView[] => read.servers.filter((s) => s.source === 'connector')

function UseConnectors({ onChange }: { onChange: () => void }) {
  const t = useT()
  const [on, setOn] = useState(true)
  useEffect(() => {
    api.getSettings().then((s) => setOn(s.claudeAiConnectors !== false))
  }, [])
  const change = (next: boolean): void => {
    log('write', { scope: 'app', key: 'claudeAiConnectors', value: next })
    setOn(next)
    void api.saveSettings({ claudeAiConnectors: next }).then(onChange)
  }
  return (
    <ExtHeadBox title={t('settings.claude.connectors.label')} sub={t('settings.ext.conn.useSub')}>
      <Switch ariaLabel={t('settings.claude.connectors.label')} on={on} onChange={change} />
    </ExtHeadBox>
  )
}

function Connectors({ roster, filter, mode, heading }: { roster: McpRosterState; filter: string; mode: McpItemMode; heading: string }) {
  const t = useT()
  const read = roster.roster!
  const all = connectorRows(read)
  const q = filter.trim().toLowerCase()
  const rows = all.filter((r) => r.name.toLowerCase().includes(q))
  const why = read.connectors
  const kind = read.capabilities.connectorKind ?? 'claude.ai'
  if (why === 'off') return <ExtEmpty title={t('settings.mcp.connectorsOff')} />
  if (why) return <ExtEmpty title={connectorsAbsentWhy(kind, why)} />
  if (!rows.length) return <ExtEmpty title={q ? t('settings.mcp.cat.noMatch') : t('settings.controls.empty')} />
  const on = rows.filter((r) => isOn(r, roster.rowLocal(r))).length
  return (
    <ExtGroup heading={<b>{heading}</b>} count={mode.switches ? t('settings.ext.mcp.ofOn', { on, all: rows.length }) : rows.length}>
      {rows.map((row) => (
        <McpItem key={row.name} row={row} read={read} roster={roster} mode={mode} onEdit={() => undefined} />
      ))}
    </ExtGroup>
  )
}

const external = (url: string) => () => void window.open(url, '_blank', 'noopener')

export function ConnectorsPane({ project, active }: ExtPaneProps) {
  const t = useT()
  const current = useExtEngine()
  const claude = useMcpRoster(project?.id, 'claude', active && current === 'claude')
  const codex = useMcpRoster(project?.id, 'codex', active && current === 'codex')
  const [filter, setFilter] = useState('')
  const count = (r: McpRosterState, engine: AgentEngine) => tabCount(!project ? 0 : r.roster ? connectorRows(r.roster).length : undefined, engine, current)

  return (
    <ExtFrame
      tabs={[
        { engine: 'claude', count: count(claude, 'claude') },
        { engine: 'codex', count: count(codex, 'codex') },
        {
          engine: 'antigravity',
          count: 'none',
          why: t('settings.ext.none.agyConnectors'),
          whyMore: (
            <button type="button" className="sx-lnk" onClick={() => useStore.getState().openSettings('mcpapp', 'antigravity')}>
              {t('settings.ext.none.agyConnectorsLink')}
            </button>
          )
        }
      ]}
    >
      {(engine) =>
        engine === 'claude' ? (
          <>
            <ExtToolbar filter={filter} onFilter={setFilter} placeholder={t('settings.ext.filter.connectors')}>
              <Button small onClick={external(CLAUDE_CONNECTORS_URL)}>
                {t('settings.ext.conn.manage')}
              </Button>
              {project && <CheckAgain roster={claude} project={project} />}
            </ExtToolbar>
            <UseConnectors onChange={() => void claude.read()} />
            {project ? (
              <RosterBody roster={claude}>
                {() => (
                  <Connectors
                    roster={claude}
                    filter={filter}
                    heading={t('settings.ext.conn.fromAccount')}
                    mode={{ health: true, switches: false, own: false, pluginLine: false }}
                  />
                )}
              </RosterBody>
            ) : (
              <ExtEmpty title={t('settings.ext.conn.noProject')} />
            )}
          </>
        ) : (
          <>
            <ExtToolbar filter={filter} onFilter={setFilter} placeholder={t('settings.ext.conn.filterApps')}>
              <Button small onClick={external(BROWSE_CHATGPT_APPS.url)}>
                {BROWSE_CHATGPT_APPS.label}
              </Button>
              {project && <CheckAgain roster={codex} project={project} />}
            </ExtToolbar>
            <ExtNote>{t('settings.ext.conn.codexNote')}</ExtNote>
            {project ? (
              <RosterBody roster={codex}>
                {() => (
                  <Connectors
                    roster={codex}
                    filter={filter}
                    heading={t('settings.ext.conn.apps')}
                    mode={{ health: false, switches: true, own: false, pluginLine: false, authLine: t('settings.ext.conn.notConnected') }}
                  />
                )}
              </RosterBody>
            ) : (
              <ExtEmpty title={t('settings.ext.conn.noProject')} />
            )}
          </>
        )
      }
    </ExtFrame>
  )
}
