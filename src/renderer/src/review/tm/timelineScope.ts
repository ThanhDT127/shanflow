// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { TimelinePoint, TimelinePointFile } from './contract'
import { getT, type T } from '../../i18n'

export type TimelineScope =
  | { kind: 'project' }
  | { kind: 'folder'; dir: string }
  | { kind: 'session'; sessionId: string; name: string }
  | { kind: 'file'; path: string; fileName: string }

export type ScopeLevel = TimelineScope['kind']

export function filterPoints(points: TimelinePoint[], scope: TimelineScope): TimelinePoint[] {
  switch (scope.kind) {
    case 'project':
      return points
    case 'folder':
      return points.filter((p) => p.files.some((f) => f.path.startsWith(scope.dir)))
    case 'session':
      return points.filter((p) => p.sessionId === scope.sessionId)
    case 'file':
      return points.filter((p) => p.files.some((f) => f.path === scope.path))
  }
}

export function sameScope(a: TimelineScope, b: TimelineScope): boolean {
  if (a.kind !== b.kind) return false
  if (a.kind === 'folder' && b.kind === 'folder') return a.dir === b.dir
  if (a.kind === 'session' && b.kind === 'session') return a.sessionId === b.sessionId
  if (a.kind === 'file' && b.kind === 'file') return a.path === b.path
  return true
}

export function scopeValueLabel(scope: TimelineScope, t: T = getT()): string {
  switch (scope.kind) {
    case 'project':
      return t('review.tm.wholeProject')
    case 'folder':
      return scope.dir
    case 'file':
      return scope.fileName
    case 'session':
      return scope.sessionId === '' ? t('review.tm.external') : scope.name
  }
}

export interface ScopeTarget {
  scope: TimelineScope
  name: string
  sub: string
}

export function scopeTargets(points: TimelinePoint[], level: ScopeLevel, t: T = getT()): ScopeTarget[] {
  switch (level) {
    case 'project':
      return [{ scope: { kind: 'project' }, name: t('review.tm.wholeProject'), sub: t('review.tm.allFiles') }]
    case 'folder':
      return folderTargets(points, t)
    case 'file':
      return fileTargets(points, t)
    case 'session':
      return sessionTargets(points, t)
  }
}

function ancestorDirs(path: string): string[] {
  const parts = path.split('/')
  parts.pop()
  const dirs: string[] = []
  let acc = ''
  for (const part of parts) {
    acc += `${part}/`
    dirs.push(acc)
  }
  return dirs
}

function folderTargets(points: TimelinePoint[], t: T): ScopeTarget[] {
  const filesByDir = new Map<string, Set<string>>()
  for (const p of points)
    for (const f of p.files)
      for (const dir of ancestorDirs(f.path)) {
        const set = filesByDir.get(dir) ?? new Set<string>()
        set.add(f.path)
        filesByDir.set(dir, set)
      }
  return [...filesByDir.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([dir, set]) => ({
      scope: { kind: 'folder', dir },
      name: dir,
      sub: t('common.fileCount', { count: set.size })
    }))
}

function fileTargets(points: TimelinePoint[], t: T): ScopeTarget[] {
  const seen = new Map<string, TimelinePointFile>()
  for (const p of points) for (const f of p.files) if (!seen.has(f.path)) seen.set(f.path, f)
  return [...seen.values()]
    .sort((a, b) => a.fileName.localeCompare(b.fileName))
    .map((f) => ({
      scope: { kind: 'file', path: f.path, fileName: f.fileName },
      name: f.fileName,
      sub: f.dir || t('review.tm.root')
    }))
}

function sessionTargets(points: TimelinePoint[], t: T): ScopeTarget[] {
  const byId = new Map<string, { name: string; count: number; last: number }>()
  for (const p of points) {
    const cur = byId.get(p.sessionId) ?? { name: p.sessionName, count: 0, last: 0 }
    cur.count += 1
    cur.last = Math.max(cur.last, p.at)
    byId.set(p.sessionId, cur)
  }
  return [...byId.entries()]
    .sort((a, b) => b[1].last - a[1].last)
    .map(([sessionId, s]) => ({
      scope: { kind: 'session', sessionId, name: s.name },
      name: sessionId === '' ? t('review.tm.external') : s.name,
      sub: t('review.tm.points', { count: s.count })
    }))
}

export function pointRowLabel(
  p: TimelinePoint,
  { index, count }: { index: number; count: number },
  scope: TimelineScope,
  t: T = getT()
): { turn: string | null; sess: string | null } {
  const head = index === count - 1
  if (scope.kind === 'session')
    return { turn: head ? t('review.tm.turnNow', { n: index + 1 }) : t('review.tm.turn', { n: index + 1 }), sess: null }
  if (head) return { turn: t('review.tm.now'), sess: null }
  return { turn: null, sess: scope.kind === 'project' ? p.sessionName : null }
}

export function fmtPointTime(at: number): string {
  const d = new Date(at)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function splitGloss(text: string): { title: string; summary: string | null } {
  const m = /^(.+?[.!?])\s+(\S[\s\S]*)$/.exec(text)
  return m ? { title: m[1]!, summary: m[2]! } : { title: text, summary: null }
}
