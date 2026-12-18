// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ScriptResult } from '../ports/workflow-script'

export type ScriptInput =
  | { type: 'start'; script: string; args: unknown }
  | { type: 'answer'; id: number; result: ScriptResult }

export type ScriptOutput =
  | { type: 'agent'; id: number; prompt: string; opts: Record<string, unknown> }
  | { type: 'phase' | 'log'; text: string }
  | { type: 'end'; result: ScriptResult }
