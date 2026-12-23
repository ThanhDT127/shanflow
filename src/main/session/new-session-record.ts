// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEngine, OptionOverrides, Project, Session, SessionSetup } from '@shared/protocol'
import { asProjectId, asSessionId, SCHEMA_VERSION } from '@shared/protocol'
import { modelEngine } from '@shared/engines'
import { NEW_SESSION_TITLE } from '@shared/session-title'

const ENGINE_MODEL_KEYS = ['model', 'fallbackModel'] as const

export function newSessionRecord(id: string, project: Project, setup: SessionSetup | undefined, now = Date.now()): Session {
  return {
    id: asSessionId(id),
    projectId: asProjectId(project.id),
    projectPath: project.path,
    title: NEW_SESSION_TITLE,
    status: 'idle',
    createdAt: now,
    lastActiveAt: now,
    archived: false,
    ...setupFields(setup?.engine ?? 'claude', setup?.options),
    ...(setup?.extraDirs?.length ? { extraDirs: setup.extraDirs } : {}),
    schemaVersion: SCHEMA_VERSION
  }
}

function setupFields(engine: AgentEngine, options: OptionOverrides | undefined): Pick<Session, 'engine' | 'options'> {
  const own = ownEngineOptions(engine, options)
  return { ...(engine !== 'claude' ? { engine } : {}), ...(own ? { options: own } : {}) }
}

function ownEngineOptions(engine: AgentEngine, options: OptionOverrides | undefined): OptionOverrides | undefined {
  if (!options) return undefined
  const own: OptionOverrides = { ...options }
  for (const key of ENGINE_MODEL_KEYS) {
    const model = own[key]
    if (model !== undefined && modelEngine(model) !== engine) delete own[key]
  }
  return Object.keys(own).length ? own : undefined
}
