// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ConfigScope, HooksAndCommands } from '@shared/protocol'

export interface EngineHooks {
  list(cwd: string, scope: ConfigScope): Promise<HooksAndCommands>
}
