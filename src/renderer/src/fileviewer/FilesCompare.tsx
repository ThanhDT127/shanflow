// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { InAppPlacement } from '@shared/protocol'
import { useStore } from '../store'
import { SurfaceHead } from '../components/lib/placement/SurfaceHead'
import { MaximizeButton } from '../components/lib/placement/MaximizeButton'
import { CompareGlyph } from '../components/sidebar/menu-glyphs'
import { useGitFiles } from '../components/lib/useGitFiles'
import { useReaderPrefs } from '../components/review/TimePointReader'
import { BranchCompare, CompareTitle } from './BranchCompare'
import { FILES_RUNGS, useFilesPlacement } from './filesPlacement'
import { useT } from '../i18n'

export function FilesCompareReader({
  placement,
  path,
  branch,
  maximized,
  onToggleMaximize
}: {
  placement: InAppPlacement
  path: string
  branch: string
  maximized?: boolean | undefined
  onToggleMaximize?: (() => void) | undefined
}): React.JSX.Element {
  const closeFile = useStore((s) => s.closeFilesFile)
  const t = useT()
  const hideFiles = useStore((s) => s.hideFiles)
  const browseFile = useStore((s) => s.browseFile)
  const onPlacement = useFilesPlacement()
  const prefs = useReaderPrefs()
  const git = useGitFiles()(path)
  const stamp = git ? `${git.changeType}${git.additions}:${git.deletions}` : ''
  const narrow = placement !== 'full'
  const name = path.split('/').pop() ?? path
  return (
    <div className={`glance-reader cmp-reader${narrow ? ' docked' : ''}${maximized ? ' maximized' : ''}`}>
      <SurfaceHead
        dock={narrow}
        back={narrow ? { label: t('files.title'), title: t('common.back'), onClick: closeFile } : undefined}
        title={
          <span className="cmp-head" data-tip={t('files.compare.tip', { path, branch })}>
            <CompareGlyph className="cmp-ico" />
            <CompareTitle name={name} branch={branch} />
          </span>
        }
        actions={onToggleMaximize && <MaximizeButton maximized={!!maximized} onToggle={onToggleMaximize} />}
        placement={placement}
        allowedModes={FILES_RUNGS}
        onPlacement={onPlacement}
        switcherLabel={t('files.placement')}
        onClose={hideFiles}
        closeTitle={t('files.close')}
      />
      <div className="cmp-body-wrap">
        <BranchCompare path={path} branch={branch} stamp={stamp} prefs={prefs} onOpenAt={(line) => browseFile(path, line)} />
      </div>
    </div>
  )
}
