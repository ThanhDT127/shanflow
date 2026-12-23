// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../store'
import { PlacementShell } from '../lib/placement/PlacementShell'
import type { ExpandStage } from '../lib/placement/useExpandStage'
import { ChangesFlow } from './ChangesFlow'
import { REVIEW_RUNGS } from './placement'
import { escHeldElsewhere } from './reviewEsc'
import { usePlaceChanges } from './usePlaceChanges'
import { useT } from '../../i18n'

export function ChangesOver({ placement, stage }: { placement: 'float' | 'full'; stage?: ExpandStage }): React.JSX.Element {
  const t = useT()
  const activeId = useStore((s) => s.activeId)
  const hideChanges = useStore((s) => s.hideChanges)
  const onPlacement = usePlaceChanges(null)
  const float = placement === 'float'
  return (
    <PlacementShell
      placement={placement}
      allowedModes={REVIEW_RUNGS}
      onPlacement={onPlacement}
      label={t('review.window.changes')}
      title={t('review.window.changes')}
      head={false}
      {...(float ? { widthTool: 'changes' } : {})}
      {...(stage ? { fullStage: stage } : {})}
      overlayAbove={float ? () => escHeldElsewhere(useStore.getState()) : () => true}
      onClose={hideChanges}
      closeTitle={t('review.changes.close')}
      className="changes-over"
    >
      <ChangesFlow key={activeId} placement={placement} />
    </PlacementShell>
  )
}
