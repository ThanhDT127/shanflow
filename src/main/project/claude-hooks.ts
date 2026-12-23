// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { homedir } from 'os'
import type { ConfigScope, HooksAndCommands } from '@shared/protocol'
import type { EngineHooks } from '../ports/engine-hooks'
import { claudeHooksAndCommands } from './project-config'

const NONE: HooksAndCommands = { hooks: [], commands: [], agents: [] }

export class ClaudeHooks implements EngineHooks {
  public constructor(
    private readonly plugins: (cwd: string, scope: ConfigScope) => Promise<HooksAndCommands>,
    private readonly home: string = homedir()
  ) {}

  public async list(cwd: string, scope: ConfigScope): Promise<HooksAndCommands> {
    const own = claudeHooksAndCommands(scope === 'app' ? null : cwd, this.home)
    const plugin = await this.plugins(cwd, scope).catch(() => NONE)
    return { hooks: [...own.hooks, ...plugin.hooks], commands: [...own.commands, ...plugin.commands], agents: [...own.agents, ...plugin.agents] }
  }
}
