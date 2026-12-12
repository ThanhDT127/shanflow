// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Close, Folder, FolderPlus } from '../icons'
import { folderName } from './folder-name'
import { folderParent, type Folders } from './folders'
import { getT, useT } from '../../i18n'

export const addedCount = ({ dirs }: Folders): string | undefined =>
  dirs.length ? getT()('composer.folders.added', { count: dirs.length }) : undefined

function FolderRow({ path, children }: { path: string; children: React.ReactNode }) {
  return (
    <div className="d-row" data-tip={path}>
      <Folder className="fi" />
      <span className="nm">{folderName(path)}</span>
      <span className="path">{folderParent(path)}</span>
      {children}
    </div>
  )
}

export function FoldersPanel({ folders }: { folders: Folders }) {
  const { project, dirs, add, remove } = folders
  const t = useT()
  return (
    <div className="pill-dropdown add-panel dirs-panel" role="group" aria-label={t('composer.folders.title')}>
      <div className="cap-head">
        <span className="cap-title">{t('composer.folders.title')}</span>
        <span className="cap-cnt">{addedCount(folders)}</span>
      </div>
      <div className="cap-list">
        {project && (
          <FolderRow path={project}>
            <span className="tag">{t('composer.cap.prov.project')}</span>
          </FolderRow>
        )}
        {dirs.map((dir) => (
          <FolderRow key={dir} path={dir}>
            <button type="button" className="rm" aria-label={t('composer.removeNamed', { name: folderName(dir) })} data-tip={t('common.remove')} onClick={() => remove(dir)}>
              <Close />
            </button>
          </FolderRow>
        ))}
      </div>
      <div className="d-add">
        <button type="button" className="add-opt" onClick={add}>
          <FolderPlus className="ao-ic" />
          <span className="ao-t">{t('composer.folders.add')}</span>
        </button>
      </div>
    </div>
  )
}
