// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SpeechModelPin } from './model-store'

export const SPEECH_FILE = 'speech.gguf'
export const VAD_FILE = 'vad.gguf'

const ID = 'cohere-transcribe-2.0-nano-q8_silero-vad-6.2'
const FROM = `https://downloads.shanflow.dev/models/dictation/${ID}`

export const SPEECH_MODEL: SpeechModelPin = {
  id: ID,
  parts: [
    {
      path: VAD_FILE,
      url: `${FROM}/${VAD_FILE}`,
      bytes: 1_241_056,
      sha256: '0d871a800c420fdd5d1b17a3aea4296d1c39608f0ff4a9295eb76457eb1c88e6'
    },
    {
      path: SPEECH_FILE,
      url: `${FROM}/${SPEECH_FILE}`,
      bytes: 527_797_280,
      sha256: '2afb16bce03e75f2c25aefc3dbc0eaba8734a98a6ddb3bba50147d6b6fcbcd89'
    }
  ]
}
