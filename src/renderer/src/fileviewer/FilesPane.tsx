// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { InAppPlacement } from '@shared/protocol'
import { useStore } from '../store'
import type { FilesFile } from '../store/types'
import { FilesMaster } from '../components/dock/FilesMaster'
import { GlanceReader } from './GlanceReader'
import { FilesCompareReader } from './FilesCompare'
import { useFilesPlacement } from './filesPlacement'
import { useT } from '../i18n'
import { useFilesSlide } from '../components/dock/FilesMaster'
import { ListSplit, useListStop } from '../components/lib/placement/ListStop'

const fileKey = (file: FilesFile): string => (file.compare ? `${file.path}\0${file.compare}` : file.path)

export function FilesFileReader({ placement, file }: { placement: InAppPlacement; file: FilesFile }): React.JSX.Element {
  const hideFiles = useStore((s) => s.hideFiles)
  const openFilesWindow = useStore((s) => s.openFilesWindow)
  const onPlacement = useFilesPlacement()
  const t = useT()
  const lt = useFilesSlide(fileKey(file))
  const narrow = useListStop()?.beside
    ? {}
    : { lead: lt.toggle, slide: lt.slide, ...(lt.cover ? { heading: <span className="files-title">{t('files.title')}</span> } : {}) }
  if (file.compare) return <FilesCompareReader placement={placement} path={file.path} branch={file.compare} {...narrow} />
  return (
    <GlanceReader
      path={file.path}
      line={file.line}
      onOpenWindow={openFilesWindow}
      placement={placement}
      onPlacement={onPlacement}
      {...narrow}
      onClose={hideFiles}
    />
  )
}

export function FilesPane({ placement }: { placement: 'dock' | 'float' | 'full' }): React.JSX.Element {
  const file = useStore((s) => s.filesFile)
  return (
    <ListSplit
      tool="files"
      placement={placement}
      itemKey={file && fileKey(file)}
      list={<FilesMaster placement={placement} />}
      item={file ? <FilesFileReader placement={placement} file={file} /> : null}
    />
  )
}
