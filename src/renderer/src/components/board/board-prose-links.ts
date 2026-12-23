// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { BoardNamed, GitCommit } from '@shared/protocol'
import { detectPaths, scanUserText } from '../thread/prose/userText'
import { useBoardHost } from './board-host'
import { useBoardFound, type BoardFound } from './item/board-item-found'

export type BoardProseLink = { start: number; end: number } & (
  | { kind: 'web'; href: string }
  | { kind: 'file'; raw: string; path: string }
  | { kind: 'commit'; commit: GitCommit }
)

const HASH = /\b[0-9a-f]{7,40}\b/g
const NONE: readonly BoardNamed[] = []
const slashed = (path: string): string => path.replaceAll('\\', '/')

function listedFile(raw: string, found: readonly BoardFound[]): BoardNamed | undefined {
  const file = found.find(({ kind, path }) => kind === 'file' && path && `/${slashed(path)}`.endsWith(`/${slashed(raw)}`))
  return file && { word: raw, path: file.path }
}

export function useBoardNamed(text: string): readonly BoardNamed[] {
  const { projectId } = useBoardHost()
  const [named, setNamed] = useState(NONE)
  const found = useBoardFound()
  const paths = detectPaths(text).map(({ raw }) => raw)
  const words = [...new Set([...paths, ...(text.match(HASH) ?? [])])].join('\n')
  useEffect(() => {
    if (!projectId || !words) return
    let live = true
    void window.api.boardNamed(projectId, words.split('\n')).then((next) => live && setNamed(next))
    return () => {
      live = false
    }
  }, [projectId, words])
  return [...named, ...paths.flatMap((raw) => listedFile(raw, found) ?? [])]
}

export function boardProseLinks(text: string, named: readonly BoardNamed[]): BoardProseLink[] {
  const marks = scanUserText(text, new Map(), []).flatMap((mark): BoardProseLink[] => {
    const { start, end } = mark
    if (mark.kind === 'url') return [{ start, end, kind: 'web', href: mark.href }]
    const path = mark.kind === 'path' ? named.find(({ word }) => word === mark.raw)?.path : undefined
    return path && mark.kind === 'path' ? [{ start, end, kind: 'file', raw: mark.raw, path }] : []
  })
  const hashes = [...text.matchAll(HASH)].flatMap(({ 0: hash, index: start }): BoardProseLink[] => {
    const commit = named.find(({ word }) => word === hash)?.commit
    const end = start + hash.length
    return commit && !marks.some((mark) => start < mark.end && mark.start < end) ? [{ start, end, kind: 'commit', commit }] : []
  })
  return [...marks, ...hashes].sort((a, b) => a.start - b.start)
}
