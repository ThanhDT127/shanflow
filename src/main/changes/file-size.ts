// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { lstat, readFile, readlink, stat } from 'fs/promises'
import { join } from 'path'
import type { ChangeType, DiffIgnore } from '@shared/protocol'
import { git, clog } from './git-exec'
import { DIFF } from './diff-parse'

export function diffIgnoreFlags(ignore: DiffIgnore = 'none'): string[] {
  const flags: string[] = []
  if (ignore === 'space' || ignore === 'all') flags.push('-w')
  if (ignore === 'blank' || ignore === 'all') flags.push('--ignore-blank-lines')
  return flags
}

async function blobSize(cwd: string, ref: string, path: string): Promise<number> {
  try {
    return parseInt((await git(cwd, ['cat-file', '-s', `${ref}:${path}`])).trim(), 10) || 0
  } catch {
    return 0
  }
}

async function workingSize(cwd: string, path: string): Promise<number> {
  try {
    return (await stat(join(cwd, path))).size
  } catch {
    return 0
  }
}

export async function binarySizeDelta(
  cwd: string,
  entry: { changeType: ChangeType; path: string; oldPath?: string },
  base?: string
): Promise<number> {
  const oldSize =
    entry.changeType === 'A' || entry.changeType === 'N'
      ? 0
      : await blobSize(cwd, base ?? 'HEAD', entry.oldPath ?? entry.path)
  const newSize = entry.changeType === 'D' ? 0 : await workingSize(cwd, entry.path)
  return newSize - oldSize
}

export interface FileDiffOpts {
  base?: string | undefined
  oldPath?: string | undefined
  ignore?: DiffIgnore | undefined
}

export async function fileDiff(
  cwd: string,
  path: string,
  untracked: boolean,
  opts: FileDiffOpts = {}
): Promise<string> {
  const { base, oldPath, ignore } = opts
  const ign = diffIgnoreFlags(ignore)
  try {
    if (untracked) return await untrackedDiff(cwd, path)
    if (oldPath) return await git(cwd, [...DIFF, ...ign, '-M', base ?? 'HEAD', '--', oldPath, path])
    return await git(cwd, [...DIFF, ...ign, base ?? 'HEAD', '--', path])
  } catch (e) {
    clog.debug(`fileDiff failed for ${path}: ${e instanceof Error ? e.message : e}`)
    return ''
  }
}

const MAX_UNTRACKED_BYTES = 16 * 1024 * 1024

export async function untrackedDiff(cwd: string, path: string): Promise<string> {
  const abs = join(cwd, path)
  const info = await lstat(abs).catch(() => null)
  if (!info || info.size > MAX_UNTRACKED_BYTES) return ''
  if (info.isSymbolicLink()) return addedLines(await readlink(abs))
  if (!info.isFile()) return ''
  const bytes = await readFile(abs)
  if (bytes.subarray(0, 8000).includes(0)) return `Binary files /dev/null and b/${path} differ\n`
  return addedLines(bytes.toString('utf8'))
}

function addedLines(text: string): string {
  if (!text) return ''
  const lines = text.split('\n')
  if (lines.at(-1) === '') lines.pop()
  const body = lines.map((l) => '+' + (l.endsWith('\r') ? l.slice(0, -1) : l)).join('\n')
  return `@@ -0,0 +1${lines.length === 1 ? '' : `,${lines.length}`} @@\n${body}\n`
}
