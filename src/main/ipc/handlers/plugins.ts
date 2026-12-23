// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEngine, McpServerConfig } from '@shared/protocol'
import type { HandlerContext, HandlersFor } from '../handler-context'

export type PluginCommand = 'pluginRoster' | 'pluginCatalog' | 'setPluginEnabled' | 'installPlugin' | 'uninstallPlugin' | 'trustPluginHooks'
export type EngineMcpCommand = 'engineMcpServer' | 'saveEngineMcpServer' | 'removeEngineMcpServer'

export function pluginHandlers(ctx: HandlerContext): HandlersFor<PluginCommand> {
  const plugins = ctx.manager.plugins
  return {
    pluginRoster: (engine: AgentEngine, projectId: string) => plugins.roster(engine, projectId),
    pluginCatalog: (engine: AgentEngine, projectId: string) => plugins.catalog(engine, projectId),
    setPluginEnabled: (engine: AgentEngine, projectId: string, id: string, enabled: boolean) => plugins.setEnabled(engine, projectId, id, enabled),
    installPlugin: (engine: AgentEngine, projectId: string, id: string) => plugins.install(engine, projectId, id),
    uninstallPlugin: (engine: AgentEngine, projectId: string, id: string) => plugins.uninstall(engine, projectId, id),
    trustPluginHooks: (engine: AgentEngine, projectId: string, id: string) => plugins.trustHooks(engine, projectId, id)
  }
}

export function engineMcpHandlers(ctx: HandlerContext): HandlersFor<EngineMcpCommand> {
  const configs = () => ctx.manager.mcp.engineConfigs
  return {
    engineMcpServer: (engine: AgentEngine, name: string) => configs().entry(engine, name),
    saveEngineMcpServer: (engine: AgentEngine, name: string, config: McpServerConfig, before?: string) => configs().save(engine, name, config, before),
    removeEngineMcpServer: (engine: AgentEngine, name: string) => configs().remove(engine, name)
  }
}
