// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ModelId } from '@shared/protocol'

export interface ProviderRoute {
  provider?: string | undefined
  model: ModelId
}

export interface HelperRun {
  model: ModelId
  env?: Record<string, string> | undefined
}

export type LoginChange = 'login' | 'new-key'

export interface ProviderPort {
  envForSession(sessionId: string, route: ProviderRoute): Record<string, string>
  releaseSession(sessionId: string): void
  helper(route: ProviderRoute, model: ModelId): HelperRun | null
  hasKey(provider: string): boolean
  onLoginChanged(listener: (change: LoginChange) => void): void
}
