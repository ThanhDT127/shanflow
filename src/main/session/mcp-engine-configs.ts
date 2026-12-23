// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { ENGINE_NAME } from '@shared/engines'
import type { AgentEngine, McpServerConfig } from '@shared/protocol'
import type { EngineMcpConfig, Ports } from '../ports'

export class McpEngineConfigs {
  public constructor(private readonly ports: Pick<Ports, 'mcpConfigs' | 'usage'>) {}

  public async entry(engine: AgentEngine, name: string): Promise<McpServerConfig | null> {
    return (await this.of(engine).entry(name)) ?? null
  }

  public async save(engine: AgentEngine, name: string, config: McpServerConfig, before?: string): Promise<void> {
    await this.of(engine).save(name, config, before)
    if (before === undefined) this.ports.usage?.count('extension.added', { extension: 'mcp' })
  }

  public remove(engine: AgentEngine, name: string): Promise<void> {
    return this.of(engine).remove(name)
  }

  private of(engine: AgentEngine): EngineMcpConfig {
    const config = this.ports.mcpConfigs?.[engine]
    if (!config) throw new Error(`${ENGINE_NAME[engine]}’s MCP servers can’t be changed in ShanFlow.`)
    return config
  }
}
