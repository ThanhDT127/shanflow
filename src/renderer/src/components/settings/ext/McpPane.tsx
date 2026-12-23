// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { AgentEngine, McpServerView, Project } from '@shared/protocol'
import { useT } from '../../../i18n'
import { richT } from '../../../i18n/rich'
import { useStore } from '../../../store'
import type { McpInitial } from '../../../store/slices/mcp-open'
import { Button, IconButton } from '../../controls'
import { Refresh } from '../../icons'
import { useNow } from '../../lib/useNow'
import { McpEditor, type McpView } from '../../mcp/McpEditor'
import { McpList, mcpRows, type McpScope } from '../../mcp/McpList'
import { McpMoveNotice } from '../../mcp/McpMoveNotice'
import { checkedAgo } from '../../mcp/mcp-list-copy'
import { seedBlank, seedFromServer } from '../../mcp/mcp-form-config'
import { useMcpRoster, type McpRosterState } from '../../mcp/useMcpRoster'
import { ExtFrame, tabCount, useExtEngine, type ExtPaneProps } from './ExtFrame'
import { ExtEmpty, ExtNote, ExtToolbar } from './ExtParts'

const api = window.api

export function RosterBody({ roster, children }: { roster: McpRosterState; children: () => React.ReactNode }) {
  const t = useT()
  if (!roster.roster) return <ExtEmpty title={roster.readFailed ? t('settings.mcp.readFailed') : t('settings.mcp.reading')} />
  return <>{children()}</>
}

const blankFor = (scope: McpScope): McpView => ({ mode: 'form', seed: { ...seedBlank(), scope: scope === 'app' ? 'user' : 'local' }, ret: 'list', label: '' })

function editView(projectId: string, name: string, scope: string | undefined, go: (v: McpView) => void): void {
  void api.listMcpServerConfigs(projectId).then((list) => {
    const s = list.find((x) => x.name === name && (!scope || x.scope === scope))
    if (s) go({ mode: 'form', seed: seedFromServer(s), ret: 'list', label: '' })
  })
}

export function CheckAgain({ roster, project }: { roster: McpRosterState; project: Project }) {
  const t = useT()
  const now = useNow()
  const tip = roster.reading ? t('settings.mcp.fresh.checking') : t('settings.ext.mcp.checked', { ago: checkedAgo(roster.readAt, now), project: project.name })
  return (
    <IconButton variant="ghost" small label={tip} disabled={roster.reading} onClick={() => void roster.read()}>
      <Refresh />
    </IconButton>
  )
}

function ClaudeTab({
  scope,
  project,
  roster,
  filter,
  onFilter,
  onView
}: {
  scope: McpScope
  project: Project
  roster: McpRosterState
  filter: string
  onFilter: (q: string) => void
  onView: (v: McpView) => void
}) {
  const t = useT()
  const openSettings = useStore((s) => s.openSettings)
  const edit = (row: McpServerView): void => editView(project.id, row.name, row.source, onView)
  return (
    <>
      <ExtToolbar filter={filter} onFilter={onFilter} placeholder={t('settings.ext.filter.mcp')}>
        {scope === 'app' && <CheckAgain roster={roster} project={project} />}
        {scope === 'app' && (
          <Button small onClick={() => onView({ mode: 'catalog' })}>
            {t('settings.mcp.browseCatalog')}
          </Button>
        )}
        <Button small onClick={() => onView(blankFor(scope))}>
          {t('settings.ext.mcp.addServer')}
        </Button>
      </ExtToolbar>
      <ExtNote>
        {scope === 'app'
          ? richT(t, 'settings.ext.mcp.appNote', {
              link: (
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault()
                    openSettings('mcpproj', 'claude')
                  }}
                >
                  {t('settings.ext.mcp.appNoteLink')}
                </a>
              )
            })
          : t('settings.ext.mcp.projectNote')}
      </ExtNote>
      {scope === 'project' && roster.roster && <McpMoveNotice projectId={project.id} />}
      <RosterBody roster={roster}>{() => <McpList read={roster.roster!} roster={roster} scope={scope} filter={filter} onEdit={edit} />}</RosterBody>
    </>
  )
}

const ENGINE_BLANK: McpView = { mode: 'form', seed: { ...seedBlank(), scope: 'user' }, ret: 'list', label: '' }

function editEngineView(engine: AgentEngine, name: string, go: (v: McpView) => void): void {
  void api.engineMcpServer(engine, name).then((config) => {
    if (config) go({ mode: 'form', seed: seedFromServer({ name, scope: 'user', projectDisabled: false, config }), ret: 'list', label: '' })
  })
}

function EngineNote({ engine }: { engine: AgentEngine }) {
  const t = useT()
  if (engine === 'antigravity') return <ExtNote>{t('settings.ext.mcp.agyNote', { file: t('settings.mcp.agyUserFile') })}</ExtNote>
  const file = (
    <a
      href="#"
      onClick={(e) => {
        e.preventDefault()
        void api.openCodexConfig()
      }}
    >
      ~/.codex/config.toml
    </a>
  )
  return <ExtNote>{richT(t, 'settings.ext.mcp.codexNote', { file })}</ExtNote>
}

function EngineTab({
  engine,
  scope,
  roster,
  filter,
  onFilter,
  onView
}: {
  engine: AgentEngine
  scope: McpScope
  roster: McpRosterState
  filter: string
  onFilter: (q: string) => void
  onView: (v: McpView) => void
}) {
  const t = useT()
  return (
    <>
      <ExtToolbar filter={filter} onFilter={onFilter} placeholder={t('settings.ext.filter.mcp')}>
        <Button small onClick={() => onView({ mode: 'catalog' })}>
          {t('settings.mcp.browseCatalog')}
        </Button>
        <Button small onClick={() => onView(ENGINE_BLANK)}>
          {t('settings.ext.mcp.addServer')}
        </Button>
      </ExtToolbar>
      <EngineNote engine={engine} />
      <RosterBody roster={roster}>
        {() => <McpList read={roster.roster!} roster={roster} scope={scope} filter={filter} onEdit={(row) => editEngineView(engine, row.name, onView)} />}
      </RosterBody>
    </>
  )
}

function initialView(init: McpInitial, scope: McpScope): McpView | null {
  if (init.mode === 'add') return blankFor(scope)
  if (init.mode === 'catalog') return { mode: 'catalog' }
  return init.mode === 'roster' ? { mode: 'list' } : null
}

function useMcpViews(active: boolean, scope: McpScope, projectId: string | undefined, engine: AgentEngine) {
  const [filter, setFilter] = useState('')
  const [view, setView] = useState<McpView>({ mode: 'list' })
  const init = useStore((s) => s.mcpInitial)
  useEffect(() => setView({ mode: 'list' }), [engine])
  useEffect(() => {
    if (!active || !init || !projectId) return
    useStore.setState({ mcpInitial: null })
    if (init.mode === 'roster') setFilter(init.focus?.split(':').pop() ?? '')
    const next = initialView(init, scope)
    if (next) setView(next)
    else if (init.mode === 'edit' && init.name) editView(projectId, init.name, undefined, setView)
  }, [active, init, projectId])
  return { filter, setFilter, view, setView }
}

export function McpPane({ scope, project, active }: ExtPaneProps) {
  const t = useT()
  const current = useExtEngine()
  const claude = useMcpRoster(project?.id, 'claude', active && current === 'claude')
  const codex = useMcpRoster(project?.id, 'codex', active && current === 'codex')
  const agy = useMcpRoster(project?.id, 'antigravity', active && current === 'antigravity')
  const { filter, setFilter, view, setView } = useMcpViews(active, scope, project?.id, current)
  const count = (r: McpRosterState, engine: AgentEngine) => tabCount(r.roster ? mcpRows(r.roster, scope).length : undefined, engine, current)

  return (
    <ExtFrame
      tabs={[
        { engine: 'claude', count: count(claude, 'claude') },
        { engine: 'codex', count: count(codex, 'codex') },
        { engine: 'antigravity', count: count(agy, 'antigravity') }
      ]}
    >
      {(engine) => {
        if (!project) return <ExtEmpty title={t('settings.ext.mcp.noProject')} />
        const roster = engine === 'codex' ? codex : engine === 'antigravity' ? agy : claude
        if (view.mode !== 'list')
          return (
            <McpEditor
              active={active}
              projectId={project.id}
              engine={engine}
              scope={scope === 'app' ? 'user' : 'local'}
              view={view}
              installed={new Set(roster.roster?.servers.map((s) => s.name))}
              onView={setView}
              onChanged={(name) => void (name ? roster.saved(name) : roster.read())}
            />
          )
        if (engine !== 'claude') return <EngineTab engine={engine} scope={scope} roster={roster} filter={filter} onFilter={setFilter} onView={setView} />
        return <ClaudeTab scope={scope} project={project} roster={claude} filter={filter} onFilter={setFilter} onView={setView} />
      }}
    </ExtFrame>
  )
}
