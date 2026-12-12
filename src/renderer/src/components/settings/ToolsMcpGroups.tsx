// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Project } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { trace } from '../lib/trace'
import { SetEmpty } from './controls'
import { ToolLbl } from './engine-controls'
import { McpSummary } from './McpSummary'
import { useCodexRoster } from './useCodexRoster'

const api = window.api
const log = trace('settings')

export function ClaudeMcpGroup({ project, active }: { project: Project; active: boolean }) {
  const openMcp = useStore((s) => s.openMcp)
  const t = useT()
  return (
    <>
      <ToolLbl label={t('settings.plugins.detail.mcpServers')} source=".mcp.json">
        <button type="button" className="reset-link" onClick={() => openMcp()}>
          {t('settings.manageOut')}
        </button>
      </ToolLbl>
      <McpSummary projectId={project.id} scope="project" active={active} />
    </>
  )
}

export function CodexMcpGroup({ project, active }: { project: Project; active: boolean }) {
  const roster = useCodexRoster(project.id, active)
  const servers = roster?.filter((s) => s.source === 'project')
  const source = `${project.path}/.codex/config.toml`
  const t = useT()
  return (
    <>
      <ToolLbl label={t('settings.plugins.detail.mcpServers')} source=".codex/config.toml">
        {!!servers?.length && (
          <button
            type="button"
            className="reset-link"
            onClick={() => {
              log('openConfigFile', { projectId: project.id, path: source })
              void api.openConfigFile(project.id, source)
            }}
          >
            {t('settings.openOut')}
          </button>
        )}
      </ToolLbl>
      {servers?.length === 0 && (
        <SetEmpty />
      )}
      {servers?.map((s) => (
        <div className="set-row cfg-row" key={s.name}>
          <div className="info">
            <b>
              {s.name}
              <span className="tt">{s.transport}</span>
            </b>
          </div>
          <div className="ctl">
            <span className="prov-state" data-tip={t('settings.tools.codexSet')}>
              {t('settings.tools.alwaysOn')}
            </span>
          </div>
        </div>
      ))}
    </>
  )
}
