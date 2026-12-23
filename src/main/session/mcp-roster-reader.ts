// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { McpRoster, McpRosterRead, McpServerStatus } from '@shared/protocol'
import type { McpApproval, McpRosterHandle, Ports } from '../ports'
import { claudeRoster, type OwnServerDecl, type ProjectServerDecl } from '../mcp/claude-roster'
import { spawnRejectedMcpjson } from '../mcp/mcpjson-spawn-gate'

export interface McpRosterSources {
  projectPath(projectId: string): string
  approval(projectPath: string): Promise<McpApproval>
  sessionStatus(sessionId: string): Promise<McpServerStatus[] | null>
  sessionDisabled(sessionId: string): string[]
  connectorsOff(): boolean
}

type RosterPorts = Pick<Ports, 'projectConfig' | 'agent' | 'providers'>

export class McpRosterReader {
  private readonly handleReads = new Map<string, Promise<McpServerStatus[] | null>>()
  private readonly held = new Map<string, McpServerStatus[]>()
  private forgotten = 0

  public constructor(
    private readonly ports: RosterPorts,
    private readonly sources: McpRosterSources
  ) {}

  public async roster(projectId: string, sessionId?: string, read?: McpRosterRead): Promise<McpRoster> {
    const path = this.sources.projectPath(projectId)
    const configured = this.ports.projectConfig.listMcpServerConfigs(path)
    const projectServers: ProjectServerDecl[] = configured
      .filter((s) => s.scope === 'project')
      .map(({ name, config, projectDisabled, declaredIn }) => ({ name, config, projectDisabled, ...(declaredIn ? { declaredIn } : {}) }))
    const ownServers: OwnServerDecl[] = configured.flatMap(({ name, scope, config, projectDisabled }) =>
      scope === 'project' ? [] : [{ name, scope, config, projectDisabled }]
    )
    const approval = await this.sources.approval(path)
    const session = sessionId ? await this.sources.sessionStatus(sessionId) : null
    const held = read === 'cached' ? this.held.get(path) : undefined
    const live =
      session ?? held ?? (await this.readByHandle(path, spawnRejectedMcpjson(projectServers.map((s) => s.name), approval)))
    const connectors = this.connectorsAbsent()
    return claudeRoster({
      live,
      ...(connectors ? { connectors } : {}),
      projectServers,
      ownServers,
      approval,
      sessionDisabled: sessionId ? this.sources.sessionDisabled(sessionId) : [],
      fromRosterHandle: !session && live !== null
    })
  }

  private connectorsAbsent(): McpRoster['connectors'] {
    if (this.sources.connectorsOff()) return 'off'
    return this.ports.providers?.hasKey('claude') ? 'api-key' : this.ports.agent.authWithoutConnectors?.()
  }

  public forget(names: string[]): void {
    this.forgotten++
    this.handleReads.clear()
    for (const [path, live] of this.held) this.held.set(path, live.filter((s) => !names.includes(s.name)))
  }

  private readByHandle(path: string, disabledMcpjson: string[]): Promise<McpServerStatus[] | null> {
    const open = this.ports.agent.openMcpRosterHandle
    if (!open) return Promise.resolve(null)
    const pending = this.handleReads.get(path)
    if (pending) return pending
    const forgotten = this.forgotten
    const read = (async () => {
      let handle: McpRosterHandle | undefined
      try {
        handle = open({ cwd: path, disabledMcpjson, ...(this.sources.connectorsOff() ? { connectorsOff: true } : {}) })
        const live = await handle.settled()
        if (forgotten === this.forgotten) this.held.set(path, live)
        return live
      } catch {
        return null
      } finally {
        handle?.close()
      }
    })()
    this.handleReads.set(path, read)
    void read.then(() => {
      if (this.handleReads.get(path) === read) this.handleReads.delete(path)
    })
    return read
  }
}
