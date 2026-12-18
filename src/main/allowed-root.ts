// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { existsSync, lstatSync, readFileSync, realpathSync } from 'fs'
import { resolve, sep, join, dirname, basename, isAbsolute } from 'path'
import { homedir } from 'os'
import { imageMime } from '@shared/file-lang'
import { isSharePath } from '@shared/share-path'
import type { ProjectStore } from './ports'

export function viewerRoots(store: ProjectStore): string[] {
  return [join(homedir(), '.claude'), ...store.listProjects().map((p) => p.path)]
}

export function canonicalPath(p: string): string {
  try {
    return realpathSync.native(p)
  } catch {
    const parent = dirname(p)
    if (parent === p) return resolve(p)
    return join(canonicalPath(parent), basename(p))
  }
}

export function underAllowedRoot(p: string, roots: string[]): boolean {
  if (isSharePath(p)) return false
  const rp = canonicalPath(p)
  return roots.some((root) => {
    const rr = canonicalPath(root)
    return rp === rr || rp.startsWith(rr + sep)
  })
}

const GIT_METADATA = /(?:^|[\\/])(?:\.git|git~1)[. ]*(?:[\\/:]|$)/i

export function writerPath(cwd: string, path: string, from = cwd): boolean {
  if (!path || path.startsWith('~') || path.split(/[\\/]/).includes('..') || isSharePath(path)) return false
  const target = isAbsolute(path) ? path : join(from, path)
  try {
    let at = target
    while (!lstatSync(at, { throwIfNoEntry: false })) {
      if (dirname(at) === at) return false
      at = dirname(at)
    }
    realpathSync.native(at)
    return !GIT_METADATA.test(target) && !GIT_METADATA.test(canonicalPath(target)) && underAllowedRoot(target, [cwd])
  } catch {
    return false
  }
}

function imageType(p: string): string | null {
  return imageMime(p) ?? (/\.svg$/i.test(p) ? 'image/svg+xml' : null)
}

export function readImageData(p: string): string | null {
  try {
    const mime = imageType(p)
    if (!mime || isSharePath(p) || !existsSync(p)) return null
    return `data:${mime};base64,${readFileSync(p).toString('base64')}`
  } catch {
    return null
  }
}
