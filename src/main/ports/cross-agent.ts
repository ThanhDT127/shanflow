// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent, HistoryItem, ModelId, TaskEndStatus, TaskUsage, ThinkingMode } from '@shared/protocol'

export interface CrossAgentSpec {
  parentSessionId: string
  taskId: string
  cwd: string
  writes?: boolean
  gitRoots?: string[]
  network?: boolean
  bypass?: boolean
  prompt: string
  model: ModelId
  effort: ThinkingMode
  signal: AbortSignal
  spawnEnv?: Record<string, string>
}

export interface CrossAgentSink {
  emit(event: AgentEvent): void
  progress(usage: TaskUsage, lastToolName?: string): void
}

export interface CrossAgentOutcome {
  status: TaskEndStatus
  text: string
  history: HistoryItem[]
  usage: TaskUsage
}

export interface CrossAgentRunner {
  runCrossAgent(spec: CrossAgentSpec, sink: CrossAgentSink): Promise<CrossAgentOutcome>
}

