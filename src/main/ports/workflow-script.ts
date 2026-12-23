// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export const MAX_AGENTS = 20
export const AGENT_LIMIT = `A workflow can run at most ${MAX_AGENTS} agents.`

export interface ScriptHost {
  agent(prompt: string, opts: Record<string, unknown>): Promise<unknown>
  log(message: string): void
  phase(title: string): void
}

export type ScriptResult = { ok: true; value: unknown } | { ok: false; error: string }

export type WorkflowScript = (script: string, args: unknown, host: ScriptHost, signal: AbortSignal) => Promise<ScriptResult>
