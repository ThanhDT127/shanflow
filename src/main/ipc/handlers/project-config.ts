// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { homedir } from 'os'
import { net, shell } from 'electron'
import { join } from 'path'
import { underAllowedRoot } from '../../allowed-root'
import { openUnlessRunnable } from './os'
import { runsWhenOpened } from '../../platform/runs-when-opened'
import type { ConfigScope, ElicitationAnswer, EngineScope, InstructionFileKey, McpConfigScope, McpRosterRead, SandboxEdit, ScaffoldKind } from '@shared/protocol'
import { McpRegistry } from '../../project/mcp-registry'
import { codexConfigFile, removableConfigFile } from '../../project/config-dirs'
import type { HandlerContext, HandlersFor } from '../handler-context'

const CODEX_HOME = join(homedir(), '.codex')
const CODEX_AGENTS_MD = join(CODEX_HOME, 'AGENTS.md')
const CODEX_CONFIG = join(CODEX_HOME, 'config.toml')

const registry = new McpRegistry((url, init) => net.fetch(url, init))

export function projectConfigHandlers(
  ctx: HandlerContext
): HandlersFor<
  | 'saveDynamicWorkflows'
  | 'getClaudeMd'
  | 'saveClaudeMd'
  | 'getMemoryInfo'
  | 'listPermissionRules'
  | 'getSandboxSettings'
  | 'setSandboxSettings'
  | 'removePermissionRule'
  | 'hooksAndCommands'
  | 'scaffoldConfigEntry'
  | 'removeConfigEntry'
  | 'openConfigFile'
  | 'createInstructionFile'
  | 'openCodexConfig'
  | 'codexMcpRoster'
  | 'getProjectVcs'
  | 'setProjectMcpServerEnabled'
  | 'listMcpServerConfigs'
  | 'saveMcpServer'
  | 'removeMcpServer'
  | 'setMcpServerApproval'
  | 'mcpMoveNotice'
  | 'dismissMcpMoveNotice'
  | 'listMcpCatalog'
  | 'mcpRoster'
  | 'reconnectMcpServer'
  | 'signInMcpServer'
  | 'signOutMcpServer'
  | 'reconnectProjectMcpServer'
  | 'answerElicitation'
  | 'predictColdWrite'
  | 'testMcpServer'
> {
  return {
    saveDynamicWorkflows: (projectId: string, value: 'on' | 'off' | null) => {
      ctx.settingsStore.saveDynamicWorkflows(projectId, value)
    },
    getClaudeMd: (projectId: string) => ctx.manager.projectAdmin.getClaudeMd(projectId),
    saveClaudeMd: (projectId: string, content: string) => ctx.manager.projectAdmin.saveClaudeMd(projectId, content),
    getMemoryInfo: (projectId: string) => ctx.manager.projectAdmin.getMemoryInfo(projectId),
    listPermissionRules: (projectId: string) => ctx.manager.projectAdmin.listPermissionRules(projectId),
    getSandboxSettings: (projectId: string) => ctx.manager.projectAdmin.getSandboxSettings(projectId),
    setSandboxSettings: (projectId: string, edit: SandboxEdit) => ctx.manager.projectAdmin.setSandboxSettings(projectId, edit),
    removePermissionRule: (projectId: string, toolName: string) =>
      ctx.manager.projectAdmin.removePermissionRule(projectId, toolName),
    hooksAndCommands: (projectId: string, engine: 'claude' | 'codex', scope: ConfigScope) => ctx.manager.hooks.list(projectId, engine, scope),
    scaffoldConfigEntry: (projectId: string, kind: ScaffoldKind, scope: ConfigScope) => ctx.manager.hooks.scaffold(projectId, kind, scope),
    removeConfigEntry: async (projectId: string, path: string) => {
      const project = ctx.projectStore.getProject(projectId)
      if (project && removableConfigFile(path, project.path)) await shell.trashItem(path)
    },
    openConfigFile: async (projectId: string, path: string) => {
      const project = ctx.projectStore.getProject(projectId)
      if (!project) return
      const codex = codexConfigFile(path, project.path, process.env.CODEX_HOME || CODEX_HOME)
      if (!codex && !underAllowedRoot(path, [project.path, join(homedir(), '.claude'), CODEX_AGENTS_MD])) return
      await openUnlessRunnable(path, () => shell.openPath(path))
    },
    createInstructionFile: (projectId: string, file: InstructionFileKey) =>
      ctx.manager.projectAdmin.createInstructionFile(projectId, file),
    openCodexConfig: async () => {
      const config = CODEX_CONFIG
      if (await runsWhenOpened(config)) return shell.showItemInFolder(config)
      if (await shell.openPath(config)) await shell.openPath(CODEX_HOME)
    },
    codexMcpRoster: (projectId: string) => ctx.manager.mcp.codexRoster(projectId),
    getProjectVcs: (projectId: string) => ctx.manager.projectAdmin.getProjectVcs(projectId),
    setProjectMcpServerEnabled: (projectId: string, name: string, enabled: boolean, scope?: EngineScope) =>
      ctx.manager.mcp.setProjectMcpServerEnabled(projectId, name, enabled, scope),
    listMcpServerConfigs: (projectId: string) => ctx.manager.mcp.listMcpServerConfigs(projectId),
    saveMcpServer: (projectId: string, edit) => ctx.manager.mcp.saveMcpServer(projectId, edit),
    removeMcpServer: (projectId: string, scope: McpConfigScope, name: string) =>
      ctx.manager.mcp.removeMcpServer(projectId, scope, name),
    setMcpServerApproval: (projectId: string, name: string, approved: boolean) =>
      ctx.manager.mcp.setMcpServerApproval(projectId, name, approved),
    mcpMoveNotice: async (projectId: string) => ctx.manager.mcp.mcpMoveNotice(projectId),
    dismissMcpMoveNotice: async (projectId: string) => ctx.manager.mcp.dismissMcpMoveNotice(projectId),
    listMcpCatalog: (query?: string) => registry.list(query),
    mcpRoster: (projectId: string, scope?: EngineScope, read?: McpRosterRead) => ctx.manager.mcp.roster(projectId, scope, read),
    reconnectMcpServer: (sessionId: string, name: string) => ctx.manager.mcp.reconnectMcpServer(sessionId, name),
    signInMcpServer: (projectId: string, name: string, scope?: EngineScope) =>
      ctx.manager.mcp.signInMcpServer(projectId, name, scope),
    signOutMcpServer: (projectId: string, name: string) => ctx.manager.mcp.signOutMcpServer(projectId, name),
    reconnectProjectMcpServer: (projectId: string, name: string) =>
      ctx.manager.mcp.reconnectProjectMcpServer(projectId, name),
    answerElicitation: (requestId: string, answer: ElicitationAnswer) => ctx.manager.gates.answerElicitation(requestId, answer),
    predictColdWrite: (sessionId: string) => ctx.manager.engine.coldWriteRisk(sessionId),
    testMcpServer: (projectId: string, scope: McpConfigScope, name: string) =>
      ctx.manager.mcp.testMcpServer(projectId, scope, name),
  }
}
