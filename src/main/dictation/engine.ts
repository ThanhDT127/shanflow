// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import os from 'node:os'
import { join } from 'node:path'
import type { DictationLang } from '@shared/protocol'
import { RATE } from './phrases'
import { SPEECH_FILE, VAD_FILE } from './speech-models'

export type SpeechLibrary = Pick<typeof import('transcribe-cpp'), 'TranscribeModel'>

export interface Engine {
  backend: string
  vad: {
    reset(): Promise<void>
    feed(samples: Float32Array): Promise<ArrayLike<number>>
    flush(): Promise<ArrayLike<number>>
  }
  read(samples: Float32Array, lang: DictationLang): Promise<string>
}

const MOST_THREADS = 4

async function loadSpeech({ TranscribeModel }: SpeechLibrary, file: string, backend: 'auto' | 'cpu') {
  const model = await TranscribeModel.load(file, { backend })
  try {
    const session = model.createSession({ nThreads: Math.min(MOST_THREADS, os.availableParallelism()) })
    await session.run(new Float32Array(RATE), { timestamps: 'none', language: 'en' })
    return { session, backend: model.backend }
  } catch (err) {
    model.dispose()
    throw err
  }
}

const partialText = (err: unknown): string | undefined => (err as { partialResult?: { text: string } }).partialResult?.text

export async function loadEngine(library: SpeechLibrary, dir: string): Promise<Engine> {
  const file = join(dir, SPEECH_FILE)
  const { session, backend } = await loadSpeech(library, file, 'auto').catch(() => loadSpeech(library, file, 'cpu'))
  const vad = (await library.TranscribeModel.load(join(dir, VAD_FILE), { backend: 'cpu' })).createVadSession({ nThreads: 1 })
  return {
    backend,
    vad: {
      reset: () => vad.streamReset(),
      feed: async (samples) => (await vad.streamFeed(samples)).probs,
      flush: async () => (await vad.streamFlush()).probs
    },
    read: async (samples, language) => {
      try {
        return (await session.run(samples, { timestamps: 'none', language })).text.trim()
      } catch (err) {
        const text = partialText(err)
        if (text === undefined) throw err
        return text.trim()
      }
    }
  }
}
