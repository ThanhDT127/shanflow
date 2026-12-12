// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { McpServerFull, McpServerState, McpServerStatus } from '@shared/protocol'
import { mcpDotState, type McpDot } from '@shared/mcp'
import { useT } from '../../i18n'
import { SetEmpty } from './controls'
import { textRecord } from '../../i18n/lazy'

const api = window.api

const STATE_TEXT: Record<McpDot, string> = textRecord({
  off: 'settings.off',
  connected: 'settings.mcp.state.connected',
  failed: 'settings.mcp.state.failedToConnect',
  'needs-auth': 'settings.mcp.state.needsAuth',
  connecting: 'settings.mcp.state.connecting',
  neutral: 'settings.mcp.state.configured'
})

const LIVE: Partial<Record<McpServerState, McpServerStatus['status']>> = {
  connected: 'connected',
  'needs-auth': 'needs-auth',
  failed: 'failed',
  starting: 'pending',
  disabled: 'disabled'
}

type Status = Record<string, McpServerStatus['status'] | undefined>

const readStatus = new Map<string, { key: string; status: Status }>()
const UNSETTLED: ReadonlySet<McpServerStatus['status'] | undefined> = new Set(['failed', 'needs-auth', 'pending'])
const keyOf = (list: McpServerFull[]): string => JSON.stringify(list.map((s) => [s.name, s.config, s.projectDisabled]))
const keeps = (status: Status): boolean => Object.values(status).every((v) => !UNSETTLED.has(v))

export function McpSummary({
  projectId,
  scope,
  active
}: {
  projectId: string
  scope: 'user' | 'project'
  active: boolean
}) {
  const [servers, setServers] = useState<McpServerFull[] | null>(null)
  const [status, setStatus] = useState<Status>({})
  const [probing, setProbing] = useState(true)
  const t = useT()

  useEffect(() => {
    let stale = false
    api.listMcpServerConfigs(projectId).then((list) => {
      if (!stale) setServers(list.filter((s) => s.scope === scope))
    })
    return () => {
      stale = true
    }
  }, [projectId, scope, active])

  const key = servers && keyOf(servers)
  useEffect(() => {
    if (!active || !key) return
    const known = readStatus.get(projectId)
    if (key === '[]' || (known?.key === key && keeps(known.status))) {
      setStatus(known?.status ?? {})
      setProbing(false)
      return
    }
    let stale = false
    setProbing(true)
    api
      .mcpRoster(projectId, { engine: 'claude', projectId })
      .then((roster) => {
        const next: Status = Object.fromEntries(roster.servers.map((s) => [s.name, LIVE[s.state]]))
        readStatus.set(projectId, { key, status: next })
        if (!stale) setStatus(next)
      })
      .catch(() => {})
      .finally(() => {
        if (!stale) setProbing(false)
      })
    return () => {
      stale = true
    }
  }, [projectId, active, key])

  if (!servers?.length)
    return <SetEmpty />

  return (
    <>
      {servers.map((s) => {
        const dot: McpDot =
          !s.projectDisabled && probing ? 'connecting' : mcpDotState(s.projectDisabled, status[s.name])
        const remote = s.config.type === 'http' || s.config.type === 'sse'
        return (
          <div className="set-row cfg-row" key={`${s.scope}:${s.name}`}>
            <div className="info">
              <b>
                {s.name}
                <span className="tt">{s.config.type}</span>
                {remote && <span className="egress">{t('settings.mcp.egress')}</span>}
              </b>
              {s.config.description && <span>{s.config.description}</span>}
            </div>
            <div className="ctl">
              <span className="prov-state">{STATE_TEXT[dot]}</span>
            </div>
          </div>
        )
      })}
    </>
  )
}
