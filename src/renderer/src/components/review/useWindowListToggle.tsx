// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { useListToggle } from '../lib/placement/ListToggle'
import { useListSplit, type ListStop } from '../lib/placement/ListStop'
import { ChangesBrowser } from '../changes/ChangesBrowser'
import type { CommitPick } from '../changes/ChangesTreeRows'
import type { ReviewVM } from './reviewVm'

interface WindowList {
  stop: ListStop
  probe: ReactNode
  showList: boolean
  listLead: ReactNode
  itemLead: ReactNode
  slide: ReactNode
}

export function useWindowListToggle(rx: ReviewVM, dock: boolean, commit: CommitPick | null): WindowList {
  const { selected, files, selectFile } = rx
  const { stop, probe } = useListSplit('changes', 'window', !dock && selected != null)
  const lt = useListToggle({
    itemKey: dock ? undefined : selected?.path,
    beside: stop.beside,
    onColumn: stop.wide ? stop.toggle : undefined,
    list: {
      items: '.rfile',
      current: '.rfile.sel',
      width: stop.list,
      body: () => <ChangesBrowser files={files} selectedPath={selected?.path} onSelect={selectFile} commit={commit} />
    }
  })
  const peek = !dock && !stop.beside && selected != null
  return {
    stop,
    probe: !dock && probe,
    showList: !dock && (stop.beside || selected == null),
    listLead: stop.beside && lt.toggle,
    itemLead: peek && lt.toggle,
    slide: peek && lt.slide
  }
}
