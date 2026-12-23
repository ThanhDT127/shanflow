// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { McpAuthOutcome, McpCapabilities, McpRoster, McpServerView } from '@shared/protocol'
import type { EngineMcpRoster } from '../ports'
import { agyMcpServers, type AgyMcpServer } from './local/agy-data'

export const AGY_MCP_CAPABILITIES: McpCapabilities = {
  hasProjectApproval: false,
  pushesStatus: false,
  connectorKind: null,
  toggleApplies: 'nextOpen',
  disableTiers: [],
  signOut: false,
  addServer: true,
  testConnection: false
}

const READ_ONLY = 'Antigravity’s MCP servers have no switch or sign-in in ShanFlow.'

function serverView(server: AgyMcpServer): McpServerView {
  return {
    name: server.name,
    source: 'user',
    engineSource: 'user',
    transport: server.transport,
    state: server.disabled ? 'disabled' : 'unknown',
    signIn: 'none',
    editable: true,
    toggleable: false,
    ...(server.runs ? { runs: server.runs } : {}),
    tools: []
  }
}

export function agyMcpRoster(servers: readonly AgyMcpServer[]): McpRoster {
  return { engine: 'antigravity', capabilities: AGY_MCP_CAPABILITIES, freshness: 'config-only', servers: servers.map(serverView) }
}

export class AgyMcpRoster implements EngineMcpRoster {
  public constructor(private readonly dataDir: () => string) {}

  public async roster(): Promise<McpRoster> {
    const servers = await agyMcpServers(this.dataDir())
    if (!servers) throw new Error('Couldn’t read Antigravity’s MCP config.')
    return agyMcpRoster(servers)
  }

  public onChange(): () => void {
    return () => undefined
  }

  public setEnabled(): Promise<void> {
    return Promise.reject(new Error(READ_ONLY))
  }

  public signIn(): Promise<McpAuthOutcome> {
    return Promise.reject(new Error(READ_ONLY))
  }
}
