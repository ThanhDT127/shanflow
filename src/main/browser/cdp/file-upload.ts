// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { basename } from 'node:path'
import { raceSignal, withTimeout } from '../abort'
import type { PageOp } from '../control/page-op'
import { browserError } from '../errors'
import { describeRef } from './ax-format'
import { refPoint } from './input-driver'
import { unlessRefused, type Cdp } from './lease'

const CHOOSER_MS = 5_000

export type PutFiles = (cdp: Cdp, backendNodeId: number, paths: readonly string[]) => Promise<boolean>

interface Chooser {
  backendNodeId: number
  mode: 'selectSingle' | 'selectMultiple'
}

export async function uploadFiles(op: PageOp, ref: string, paths: readonly string[], putFiles: PutFiles = putPaths): Promise<string> {
  const target = op.memo.refs.target(ref)
  if (!target) throw browserError.refNotFound(ref)
  const name = describeRef(ref, target)
  const done = `${name} now has ${paths.map((p) => basename(p)).join(', ')}.`
  if (await putFiles(op.cdp, target.backendNodeId, paths)) return done
  const chooser = await chooserFrom(op, target.backendNodeId)
  if (!chooser) throw browserError.badInput(`${name} is not a file input, and clicking it opened no file chooser.`)
  if (chooser.mode === 'selectSingle' && paths.length > 1) throw browserError.badInput(`${name} takes one file.`)
  if (!(await putFiles(op.cdp, chooser.backendNodeId, paths))) throw browserError.badInput(`${name}'s file chooser refused the files.`)
  return done
}

const putPaths: PutFiles = async (cdp, backendNodeId, files) =>
  (await unlessRefused(cdp.send('DOM.setFileInputFiles', { files, backendNodeId }).then(() => true))) ?? false

async function chooserFrom(op: PageOp, backendNodeId: number): Promise<Chooser | undefined> {
  const point = await refPoint(op.cdp, backendNodeId)
  if (!point) return undefined
  let off = (): void => {}
  const opened = new Promise<Chooser>((resolve) => {
    off = op.handle.cdp.onEvent((method, params) => {
      if (method === 'Page.fileChooserOpened') resolve(params as Chooser)
    })
  })
  op.memo.uploading = true
  try {
    await op.input.click(point, { button: 'left', count: 1, modifiers: 0 })
    return await raceSignal(withTimeout<Chooser | undefined>(opened, CHOOSER_MS, () => undefined), op.signal)
  } finally {
    off()
    op.memo.uploading = false
  }
}
