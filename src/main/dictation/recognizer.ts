// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { DictationLang } from '@shared/protocol'
import type { Engine } from './engine'
import type { WorkerInput, WorkerOutput } from './messages'
import { Transcriber } from './transcriber'

export interface WorkerPort {
  on(handler: (message: WorkerInput) => void): void
  post(message: WorkerOutput): void
}

export function serveRecognizer(load: (dir: string) => Promise<Engine>, port: WorkerPort): void {
  let engine: Promise<Engine> | null = null
  let run: Transcriber | null = null

  const start = (lang: DictationLang, dir: string): void => {
    run?.cancel()
    engine ??= load(dir)
    engine.then(({ backend }) => port.post({ type: 'ready', backend }), () => undefined)
    run = new Transcriber(engine, lang, {
      heard: (words) => port.post({ type: 'heard', ...words }),
      failed: (err) => port.post({ type: 'failed', reason: err instanceof Error ? err.message : String(err) })
    })
  }
  const stop = async (): Promise<void> => {
    const stopping = run
    await stopping?.finish()
    if (run !== stopping) return
    run = null
    port.post({ type: 'settled' })
  }
  port.on((m) => {
    if (m.type === 'start') start(m.lang, m.dir)
    else if (m.type === 'audio') run?.accept(m.samples)
    else if (m.type === 'stop') void stop()
    else {
      run?.cancel()
      run = null
    }
  })
}
