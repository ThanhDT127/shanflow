// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { join, sep } from 'node:path'
import { loadEngine } from './engine'
import type { WorkerInput } from './messages'
import { serveRecognizer } from './recognizer'

const parent = process.parentPort
const PACKED = `app.asar${sep}`
const LIBRARY = process.platform === 'win32' ? 'transcribe.dll' : 'libtranscribe.dylib'

async function speechLibrary() {
  const library = await import('transcribe-cpp')
  const dir = library.artifactDir()
  if (dir.includes(PACKED)) process.env['TRANSCRIBE_LIBRARY'] = join(dir.replace(PACKED, `app.asar.unpacked${sep}`), LIBRARY)
  return library
}

serveRecognizer(async (dir) => loadEngine(await speechLibrary(), dir), {
  on: (handler) => parent.on('message', (e: { data: WorkerInput }) => handler(e.data)),
  post: (message) => parent.postMessage(message)
})
