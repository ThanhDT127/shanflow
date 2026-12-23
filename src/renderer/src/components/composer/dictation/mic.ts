// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import captureUrl from './capture-worklet.ts?worker&url'
import { showMicLevel } from './mic-level'

export class MicError extends Error {
  public constructor(public readonly kind: 'denied' | 'none') {
    super(kind)
  }
}

export interface Mic {
  close(): void
}

const RATE = 16_000

const turnOff = (stream: MediaStream): void => stream.getTracks().forEach((t) => t.stop())

async function capture(stream: MediaStream, onAudio: (samples: Float32Array) => void): Promise<Mic> {
  const ctx = new AudioContext({ sampleRate: RATE })
  await ctx.audioWorklet.addModule(captureUrl)
  const source = ctx.createMediaStreamSource(stream)
  const node = new AudioWorkletNode(ctx, 'dictation-capture')
  node.port.onmessage = ({ data }: MessageEvent<Float32Array | number>) => (typeof data === 'number' ? showMicLevel(data) : onAudio(data))
  source.connect(node)
  node.connect(ctx.destination)
  return {
    close: () => {
      node.port.onmessage = null
      node.disconnect()
      source.disconnect()
      turnOff(stream)
      void ctx.close()
    }
  }
}

export async function openMic(onAudio: (samples: Float32Array) => void): Promise<Mic> {
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    })
  } catch (err) {
    const name = (err as DOMException).name
    throw new MicError(name === 'NotFoundError' || name === 'OverconstrainedError' ? 'none' : 'denied')
  }
  return capture(stream, onAudio).catch((err: unknown) => {
    turnOff(stream)
    throw err
  })
}
