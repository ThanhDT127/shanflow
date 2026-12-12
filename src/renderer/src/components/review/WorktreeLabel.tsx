// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { IsoMark } from '../icons'
import { useT } from '../../i18n'

export function WorktreeLabel({ branch }: { branch: string }): React.JSX.Element {
  const t = useT()
  const tip = t('review.worktree.tip', { branch })
  return (
    <span className="fvr-root fvr-wt chg-wt" data-tip={tip} aria-label={tip}>
      <IsoMark />
      <span className="fvr-wt-name">{branch}</span>
    </span>
  )
}
