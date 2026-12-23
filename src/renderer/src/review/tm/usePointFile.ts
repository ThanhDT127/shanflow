// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { FileChange } from '@shared/protocol'
import { tmApi } from './api'
import type { TimelineFileText } from './contract'

const folds = (file: FileChange | undefined): file is FileChange =>
  !!file && !file.binary && (file.changeType === 'M' || file.changeType === 'R')

export function usePointFile(sessionId: string, pointId: string, file: FileChange | undefined): TimelineFileText | undefined {
  const [got, setGot] = useState<{ key: string; whole: TimelineFileText | null } | null>(null)
  const path = folds(file) ? file.path : undefined
  const key = `${pointId}\0${path}`
  useEffect(() => {
    if (!path) return
    let live = true
    tmApi()
      ?.readTimelineFile(sessionId, pointId, path)
      .then((whole) => live && setGot({ key: `${pointId}\0${path}`, whole }))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [sessionId, pointId, path])
  return got?.key === key ? (got.whole ?? undefined) : undefined
}
