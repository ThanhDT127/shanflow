// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { McpServerConfig } from '@shared/protocol'

export interface EngineMcpConfig {
  entry(name: string): Promise<McpServerConfig | undefined>
  save(name: string, config: McpServerConfig, before?: string): Promise<void>
  remove(name: string): Promise<void>
}
