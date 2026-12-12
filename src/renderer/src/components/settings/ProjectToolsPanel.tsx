// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useCallback, useEffect, useState } from 'react'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { offeredExternal } from '../composer/engine-models'
import type { Project, ProjectAutomation, ProjectConfigEntry } from '@shared/protocol'
import { trace } from '../lib/trace'
import { SetEmpty } from './controls'
import { FactDot } from '../lib/FactDot'
import { EngLbl, ToolLbl } from './engine-controls'
import { groupHooks } from './hook-registry'
import { ClaudeMcpGroup, CodexMcpGroup } from './ToolsMcpGroups'

const api = window.api
const log = trace('settings')

function HooksGroup({ auto, onOpen, settingsPath }: { auto: ProjectAutomation | null; onOpen: (path: string) => void; settingsPath: string }) {
  const grouped = groupHooks(auto?.hooks ?? [])
  const hooks = [...grouped.configured, ...grouped.unknown].flatMap((g) => g.hooks)
  const t = useT()
  return (
    <>
      <ToolLbl label={t('settings.plugins.detail.hooks')} source=".claude/settings.json" title={t('settings.tools.hooksTeach')}>
        {hooks.length > 0 && (
          <button type="button" className="reset-link" onClick={() => onOpen(settingsPath)}>
            {t('settings.openOut')}
          </button>
        )}
      </ToolLbl>
      {auto && hooks.length === 0 && (
        <SetEmpty />
      )}
      {hooks.map((h, i) => (
        <div className="set-row cfg-row" key={`${h.event}:${h.matcher}:${i}`}>
          <div className="info">
            <b>
              {h.event}
              <FactDot />
              {h.matcher || t('settings.tools.anyTool')}
            </b>
            <span>{t('settings.tools.runs', { command: h.command })}</span>
          </div>
        </div>
      ))}
    </>
  )
}

function CommandsGroup({
  entries,
  loaded,
  onOpen,
  onScaffold
}: {
  entries: ProjectConfigEntry[]
  loaded: boolean
  onOpen: (path: string) => void
  onScaffold: (kind: 'command' | 'agent') => void
}) {
  const [picking, setPicking] = useState(false)
  const t = useT()
  const pick = (kind: 'command' | 'agent'): void => {
    setPicking(false)
    onScaffold(kind)
  }
  return (
    <>
      <ToolLbl label={t('settings.tools.commands')} source=".claude/">
        {picking ? (
          <span style={{ marginLeft: 'auto', display: 'inline-flex' }}>
            <button type="button" className="reset-link" onClick={() => pick('command')}>
              {t('settings.tools.newCommand')}
            </button>
            <FactDot />
            <button type="button" className="reset-link" onClick={() => pick('agent')}>
              {t('settings.tools.newAgent')}
            </button>
          </span>
        ) : (
          <button type="button" className="reset-link" data-tip={t('settings.instructions.createTip')} onClick={() => setPicking(true)}>
            {t('settings.tools.new')}
          </button>
        )}
      </ToolLbl>
      {loaded && entries.length === 0 && (
        <SetEmpty />
      )}
      {entries.map((e) => (
        <div className="set-row cfg-row" key={e.path}>
          <div className="info">
            <b>{e.name}</b>
            <span>
              {t('settings.tools.kind', { kind: e.kind })}
              {e.description && (
                <>
                  <FactDot />
                  {e.description}
                </>
              )}
            </span>
          </div>
          <div className="ctl">
            <button type="button" className="reset-link" data-tip={t('settings.instructions.open', { file: e.relPath })} onClick={() => onOpen(e.path)}>
              {t('settings.openOut')}
            </button>
          </div>
        </div>
      ))}
    </>
  )
}

export function ProjectToolsPanel({ project, active }: { project: Project; active: boolean }) {
  const codex = useStore((s) => offeredExternal(s).includes('codex'))
  const [auto, setAuto] = useState<ProjectAutomation | null>(null)

  const read = useCallback((): (() => void) => {
    let cancelled = false
    api.getProjectAutomation(project.id).then((a) => {
      if (!cancelled) setAuto(a)
    })
    return () => {
      cancelled = true
    }
  }, [project.id])

  useEffect(read, [read])

  const open = (path: string): void => {
    log('openConfigFile', { projectId: project.id, path })
    void api.openConfigFile(project.id, path)
  }

  const scaffold = (kind: 'command' | 'agent'): void => {
    log('scaffoldConfigEntry', { projectId: project.id, kind })
    api.scaffoldConfigEntry(project.id, kind).then((path) => {
      open(path)
      read()
    })
  }

  return (
    <>
      {codex && <EngLbl engine="claude" />}
      <ClaudeMcpGroup project={project} active={active} />
      <HooksGroup auto={auto} onOpen={open} settingsPath={`${project.path}/.claude/settings.json`} />
      <CommandsGroup
        entries={[...(auto?.commands ?? []), ...(auto?.agents ?? [])]}
        loaded={auto !== null}
        onOpen={open}
        onScaffold={scaffold}
      />
      {codex && (
        <>
          <EngLbl engine="codex" />
          <CodexMcpGroup project={project} active={active} />
        </>
      )}
    </>
  )
}
