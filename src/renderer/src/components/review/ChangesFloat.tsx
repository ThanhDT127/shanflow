// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../store'
import { PlacementShell } from '../lib/placement/PlacementShell'
import { ChangesListPane } from './ChangesListPane'
import { ReviewDockReader } from './ReviewDockReader'
import { REVIEW_RUNGS } from './placement'
import { escHeldElsewhere } from './reviewEsc'
import { usePlaceChanges } from './usePlaceChanges'
import { useT } from '../../i18n'

export function ChangesFloat(): React.JSX.Element {
  const t = useT()
  const reading = useStore((s) => s.reviewDocked)
  const hideChanges = useStore((s) => s.hideChanges)
  const onPlacement = usePlaceChanges(null)
  return (
    <PlacementShell
      placement="float"
      allowedModes={REVIEW_RUNGS}
      onPlacement={onPlacement}
      label={t('review.window.changes')}
      title={t('review.window.changes')}
      head={false}
      widthTool="changes"
      overlayAbove={() => escHeldElsewhere(useStore.getState())}
      onClose={hideChanges}
      closeTitle={t('review.changes.close')}
      className="changes-float"
    >
      {reading ? <ReviewDockReader placement="float" /> : <ChangesListPane placement="float" />}
    </PlacementShell>
  )
}
