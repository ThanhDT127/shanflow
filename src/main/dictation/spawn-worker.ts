// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
/// <reference types="electron-vite/node" />
import { utilityProcess } from 'electron'
import entry from './worker?modulePath'
import type { DictationWorker } from './dictation-service'
import type { WorkerInput, WorkerOutput } from './messages'

export function spawnDictationWorker(): DictationWorker {
  const child = utilityProcess.fork(entry, [], { serviceName: 'Dictation', stdio: 'ignore' })
  let waiting: WorkerInput[] | null = []
  child.once('spawn', () => {
    for (const m of waiting ?? []) child.postMessage(m)
    waiting = null
  })
  return {
    post: (message) => (waiting ? waiting.push(message) : child.postMessage(message)),
    onMessage: (handler) => child.on('message', (m: WorkerOutput) => handler(m)),
    onExit: (handler) => child.once('exit', handler),
    kill: () => child.kill()
  }
}
