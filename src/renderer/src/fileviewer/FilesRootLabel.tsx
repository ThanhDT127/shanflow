// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { FilesWorktree } from '@shared/protocol'
import { IsoMark } from '../components/icons'
import { useT } from '../i18n'

export function FilesRootLabel({ name, path, worktree }: { name: string; path: string; worktree: FilesWorktree | undefined }): React.JSX.Element {
  const t = useT()
  if (!worktree)
    return (
      <span className="fvr-root" data-tip={path}>
        {name}/
      </span>
    )
  const tip = worktree.branch
    ? t('files.root.worktreeBranch', { name: worktree.name, branch: worktree.branch })
    : t('files.root.worktree', { name: worktree.name })
  return (
    <span className="fvr-root fvr-wt" data-tip={tip} aria-label={tip}>
      <IsoMark />
      <span className="fvr-wt-name">{worktree.name}/</span>
    </span>
  )
}
