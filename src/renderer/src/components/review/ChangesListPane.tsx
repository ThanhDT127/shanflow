// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../store'
import { SurfaceHead } from '../lib/placement/SurfaceHead'
import { ChangesPanel } from '../ChangesPanel'
import { REVIEW_RUNGS, type ReaderPlacement } from './placement'
import { useCloseChanges, usePlaceChanges } from './usePlaceChanges'
import { ChangesWorktree } from './ChangesWorktree'
import { useT } from '../../i18n'
import { useChangesSlide } from './useChangesSlide'
import { useListStop } from '../lib/placement/ListStop'

export function ChangesListPane({ placement }: { placement: ReaderPlacement }): React.JSX.Element {
  const t = useT()
  const tmOn = useStore((s) => s.tmOn)
  const narrow = !useListStop()?.beside
  const onPlacement = usePlaceChanges(null)
  const close = useCloseChanges()
  const lt = useChangesSlide(undefined, true)
  return (
    <>
      <SurfaceHead
        dock
        title={<span className="chg-title">{tmOn ? t('review.window.history') : t('review.window.changes')}</span>}
        meta={<ChangesWorktree />}
        lead={narrow ? undefined : lt.toggle}
        placement={placement}
        allowedModes={narrow ? REVIEW_RUNGS : []}
        onPlacement={onPlacement}
        switcherLabel={t('review.changes.placement')}
        {...(narrow ? { onClose: close, closeTitle: t('review.changes.close') } : {})}
      />
      <div className="pfacet show">
        <ChangesPanel />
      </div>
    </>
  )
}
