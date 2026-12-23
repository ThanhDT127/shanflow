// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, type ReactNode } from 'react'
import { useStore } from '../../store'
import type { ReviewVM } from './reviewVm'
import { ChangesPanel } from '../ChangesPanel'
import { useListToggle } from '../lib/placement/ListToggle'
import { useListStop } from '../lib/placement/ListStop'

export function useChangesSlide(path: string | null | undefined, beside = false): { toggle: ReactNode; slide: ReactNode; cover: boolean } {
  const stop = useListStop()!
  const opening = useStore((s) => (typeof s.pendingReviewOpen === 'object' ? s.pendingReviewOpen?.file : undefined))
  const tm = useStore((s) => s.tmOn)
  return useListToggle({
    itemKey: path === undefined ? path : (opening ?? path),
    beside,
    onColumn: stop.wide ? stop.toggle : undefined,
    list: {
      items: tm ? '.tp-row, .tp-files > .rfile' : '.rfile',
      current: tm ? '.tp-row.on' : '.rfile.sel',
      width: stop.list,
      body: () => (
        <div className="pfacet show">
          <ChangesPanel />
        </div>
      )
    }
  })
}

let readingOwner: object | null = null

export function useReadingPath(rx: ReviewVM): string | null {
  const setReviewReadingPath = useStore((s) => s.setReviewReadingPath)
  const path = rx.unlisted ? null : (rx.selected?.path ?? null)
  useEffect(() => {
    const me = {}
    readingOwner = me
    setReviewReadingPath(path)
    return () => {
      if (readingOwner !== me) return
      readingOwner = null
      setReviewReadingPath(null)
    }
  }, [path, setReviewReadingPath])
  return path
}
