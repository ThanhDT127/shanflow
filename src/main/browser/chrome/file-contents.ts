// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { readFile, stat } from 'node:fs/promises'
import { basename, extname } from 'node:path'
import { imageMime } from '@shared/file-lang'
import { unlessRefused, type Cdp } from '../cdp/lease'
import { chromeError } from './errors'

const PIECE_BYTES = 512 * 1024

const MIME: Record<string, string> = {
  csv: 'text/csv',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  gz: 'application/gzip',
  heic: 'image/heic',
  html: 'text/html',
  json: 'application/json',
  md: 'text/markdown',
  mov: 'video/quicktime',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  pdf: 'application/pdf',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  svg: 'image/svg+xml',
  txt: 'text/plain',
  wav: 'audio/wav',
  webm: 'video/webm',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xml: 'text/xml',
  zip: 'application/zip'
}

const mimeOf = (path: string): string => imageMime(path) ?? MIME[extname(path).slice(1).toLowerCase()] ?? ''

interface CallResult {
  result: { value?: unknown; objectId?: string }
  exceptionDetails?: unknown
}

const TAKES = 'function (count) { return this.type === "file" && (count === 1 || this.multiple) }'

const ADD_FILE = 'function (name, type, lastModified) { this.push({ name, type, lastModified, pieces: [] }) }'

const ADD_PIECE = `function (base64) {
  const text = atob(base64)
  const bytes = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i)
  this[this.length - 1].pieces.push(bytes)
}`

const SET_FILES = `function (held) {
  const data = new DataTransfer()
  for (const { name, type, lastModified, pieces } of held) data.items.add(new File(pieces, name, { type, lastModified }))
  this.files = data.files
  this.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
  this.dispatchEvent(new Event('change', { bubbles: true }))
}`

export async function putContents(cdp: Cdp, backendNodeId: number, paths: readonly string[]): Promise<boolean> {
  const node = await unlessRefused(cdp.send<{ object: { objectId?: string } }>('DOM.resolveNode', { backendNodeId }))
  const input = node?.object.objectId
  if (!input) return false
  if ((await callOn(cdp, input, TAKES, [{ value: paths.length }])) !== true) return false
  const held = (await cdp.send<CallResult>('Runtime.callFunctionOn', { objectId: input, functionDeclaration: 'function () { return [] }' })).result.objectId!
  for (const path of paths) {
    const [bytes, { mtimeMs }] = await Promise.all([readFile(path), stat(path)])
    await callOn(cdp, held, ADD_FILE, [{ value: basename(path) }, { value: mimeOf(path) }, { value: Math.round(mtimeMs) }])
    for (let at = 0; at < bytes.length; at += PIECE_BYTES) {
      await callOn(cdp, held, ADD_PIECE, [{ value: bytes.toString('base64', at, at + PIECE_BYTES) }])
    }
  }
  await callOn(cdp, input, SET_FILES, [{ objectId: held }])
  return true
}

async function callOn(cdp: Cdp, objectId: string, functionDeclaration: string, args: readonly object[]): Promise<unknown> {
  const out = await cdp.send<CallResult>('Runtime.callFunctionOn', { objectId, functionDeclaration, arguments: args, returnByValue: true })
  if (out.exceptionDetails) throw chromeError.uploadFailed()
  return out.result.value
}
