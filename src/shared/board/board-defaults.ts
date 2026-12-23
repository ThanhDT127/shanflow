// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Board, BoardActor, BoardStage, BoardType } from '@shared/protocol'

export const BOARD_USER: BoardActor = { kind: 'user' }

const stage = (id: string, name: string, review: boolean): BoardStage => ({ id, name, review, reviewer: BOARD_USER })

export const DEFAULT_BOARD_STAGES: readonly BoardStage[] = [
  stage('spec', 'Spec', true),
  stage('design', 'Design', true),
  stage('architecture', 'Architecture', false),
  stage('build', 'Build', false),
  stage('test', 'Test', false),
  stage('deploy', 'Deploy', true)
]

export const DEFAULT_BOARD_TYPES: readonly BoardType[] = [
  { id: 'feature', name: 'Feature', stageIds: DEFAULT_BOARD_STAGES.map((s) => s.id) },
  { id: 'bug', name: 'Bug', stageIds: ['spec', 'build', 'test', 'deploy'] }
]

export function freshBoard(): Board {
  return {
    version: 1,
    on: false,
    nextNumber: 1,
    stages: DEFAULT_BOARD_STAGES.map((s) => ({ ...s })),
    types: DEFAULT_BOARD_TYPES.map((t) => ({ ...t, stageIds: [...t.stageIds] })),
    topics: [],
    items: []
  }
}
