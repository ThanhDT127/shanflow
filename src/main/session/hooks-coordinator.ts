// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { homedir } from 'os'
import type { ConfigScope, HooksAndCommands, ScaffoldKind } from '@shared/protocol'
import type { Ports } from '../ports'
import { repoConfigDirLinked } from '../project/config-dirs'
import { projectPath } from './session-lookup'

type HooksPorts = Pick<Ports, 'projectStore' | 'projectConfig' | 'engineHooks'>

export class HooksCoordinator {
  public constructor(
    private readonly ports: HooksPorts,
    private readonly home: string = homedir()
  ) {}

  public list(projectId: string, engine: 'claude' | 'codex', scope: ConfigScope): Promise<HooksAndCommands> {
    const port = this.ports.engineHooks?.[engine]
    if (!port) return Promise.reject(new Error(`No hooks for ${engine}`))
    return port.list(projectPath(this.ports, projectId), scope)
  }

  public scaffold(projectId: string, kind: ScaffoldKind, scope: ConfigScope): string {
    if (scope === 'app') return this.ports.projectConfig.scaffoldConfigEntry(this.home, kind)
    const root = projectPath(this.ports, projectId)
    if (repoConfigDirLinked(root, kind)) throw new Error(`The project's .claude folder for ${kind}s links outside it`)
    return this.ports.projectConfig.scaffoldConfigEntry(root, kind)
  }
}
