// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { relativeTo, resolveViewerPath } from '../lib/viewerPath'
import type { InAppPlacement } from '@shared/protocol'
import { useStore } from '../../store'
import { useShallow } from 'zustand/react/shallow'
import { filesProjectOf, filesRoot, filesWorktree } from '../../store/files-root'
import { FilesRootLabel } from '../../fileviewer/FilesRootLabel'
import { FileTreeBrowser } from '../../fileviewer/FileTreeBrowser'
import { SurfaceHead } from '../lib/placement/SurfaceHead'
import { FILES_RUNGS, useFilesPlacement } from '../../fileviewer/filesPlacement'
import { useT } from '../../i18n'
import { useListToggle } from '../lib/placement/ListToggle'
import { useListStop } from '../lib/placement/ListStop'

export function FilesMaster({ placement }: { placement: InAppPlacement }): React.JSX.Element {
  const projectId = useStore(filesProjectOf)
  const project = useStore((s) => s.projects.find((p) => p.id === projectId))
  const worktree = useStore(useShallow((s) => filesWorktree(s, projectId)))
  const hideFiles = useStore((s) => s.hideFiles)
  const onPlacement = useFilesPlacement()
  const t = useT()
  const ownHead = !useListStop()?.beside
  const lt = useFilesSlide(undefined, true)
  return (
    <>
      <SurfaceHead
        dock
        title={<span className="files-title">{t('files.title')}</span>}
        meta={project && <FilesRootLabel name={project.name} path={project.path} worktree={worktree} />}
        lead={ownHead ? undefined : lt.toggle}
        placement={placement}
        allowedModes={ownHead ? FILES_RUNGS : []}
        onPlacement={onPlacement}
        switcherLabel={t('files.placement')}
        {...(ownHead ? { onClose: hideFiles, closeTitle: t('files.close') } : {})}
      />
      <FilesTree />
    </>
  )
}

export function FilesTree(): React.JSX.Element {
  const activeId = useStore((s) => s.activeId)
  const projectId = useStore(filesProjectOf)
  const projectPath = useStore((s) => filesRoot(s, projectId))
  const filePath = useStore((s) => s.filesFile?.path ?? null)
  const revealDir = useStore((s) => s.filesDir)
  const browseFile = useStore((s) => s.browseFile)
  const compareFile = useStore((s) => s.compareFile)
  const showFileCommit = useStore((s) => s.showFileCommit)
  const rel = filePath && projectPath ? relativeTo(projectPath, filePath) : undefined

  return (
    <div className="fv-rail glx-tree">
      <FileTreeBrowser
        root={projectPath}
        selectedPath={rel}
        revealDir={revealDir}
        onSelect={(p) => browseFile(p)}
        onCompare={(p, branch) => projectPath && compareFile(resolveViewerPath(projectPath, p), branch)}
        onHistory={activeId && projectPath ? (p, c) => showFileCommit(resolveViewerPath(projectPath, p), c) : undefined}
      />
    </div>
  )
}

export function useFilesSlide(path: string | undefined, beside = false): { toggle: React.ReactNode; slide: React.ReactNode; cover: boolean } {
  const stop = useListStop()!
  return useListToggle({
    itemKey: path,
    beside,
    onColumn: stop.wide ? stop.toggle : undefined,
    list: { items: '.ffile', current: '.ffile.cur', width: stop.list, body: () => <FilesTree /> },
  })
}
