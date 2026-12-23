// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore, reviewDockShown } from '../../store'
import { ListSplit } from '../lib/placement/ListStop'
import { ChangesListPane } from './ChangesListPane'
import { ReviewDockReader } from './ReviewDockReader'

export function ChangesFlow({ placement }: { placement: 'dock' | 'float' | 'full' }): React.JSX.Element {
  const reading = useStore((s) => placement === 'full' || (placement === 'dock' ? reviewDockShown(s) : s.reviewDocked))
  const activeId = useStore((s) => s.activeId)
  const itemKey = useStore(
    (s) => `${s.reviewReadingPath}|${s.tmOn ? s.tmTransport.sel : ''}|${s.gitHistory?.shown?.hash ?? ''}:${s.gitHistory?.file ?? ''}`
  )
  return (
    <ListSplit
      tool="changes"
      placement={placement}
      itemKey={itemKey}
      list={<ChangesListPane placement={placement} />}
      item={reading ? <ReviewDockReader key={activeId} placement={placement} /> : null}
    />
  )
}
