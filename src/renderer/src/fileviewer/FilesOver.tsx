// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../store'
import { PlacementShell } from '../components/lib/placement/PlacementShell'
import type { ExpandStage } from '../components/lib/placement/useExpandStage'
import { escHeldElsewhere } from '../components/review/reviewEsc'
import { FilesPane } from './FilesPane'
import { FILES_RUNGS, useFilesPlacement } from './filesPlacement'
import { useT } from '../i18n'

export function FilesOver({ placement, stage }: { placement: 'float' | 'full'; stage?: ExpandStage }): React.JSX.Element {
  const hideFiles = useStore((s) => s.hideFiles)
  const activeId = useStore((s) => s.activeId)
  const onPlacement = useFilesPlacement()
  const t = useT()
  return (
    <PlacementShell
      placement={placement}
      allowedModes={FILES_RUNGS}
      onPlacement={onPlacement}
      label={t('files.title')}
      title={t('files.title')}
      head={false}
      {...(placement === 'float' ? { widthTool: 'files' } : {})}
      {...(stage ? { fullStage: stage } : {})}
      overlayAbove={() => escHeldElsewhere(useStore.getState())}
      onClose={hideFiles}
      closeTitle={t('files.close')}
      className="files-over"
    >
      <FilesPane key={activeId} placement={placement} />
    </PlacementShell>
  )
}
