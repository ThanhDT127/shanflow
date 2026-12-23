// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { join } from 'node:path'
import { app, net } from 'electron'
import type { AgentEvent } from '@shared/protocol'
import { DictationService } from './dictation-service'
import { SpeechModelStore } from './model-store'
import { spawnDictationWorker } from './spawn-worker'
import { SPEECH_MODEL } from './speech-models'

const RUNS_ON = ['darwin-arm64', 'darwin-x64', 'win32-x64']

export interface Dictation {
  models: SpeechModelStore
  service: DictationService
}

export function wireDictation(emit: (event: AgentEvent) => void, count: (metric: 'dictation.used') => void): Dictation {
  const models = new SpeechModelStore({
    root: join(app.getPath('userData'), 'speech-models'),
    pin: SPEECH_MODEL,
    fetch: (url, init) => net.fetch(url, init),
    supported: RUNS_ON.includes(`${process.platform}-${process.arch}`)
  })
  return { models, service: new DictationService({ models, spawn: spawnDictationWorker, emit, count }) }
}
