// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useT } from '../../i18n'

export function RevStats({
  files,
  additions,
  deletions
}: {
  files: number
  additions: number
  deletions: number
}): React.JSX.Element {
  const t = useT()
  const total = additions + deletions
  const pct = total === 0 ? 0 : Math.round((additions / total) * 100)
  return (
    <span className="stats">
      <span className="files">
        {t('review.stats.filesChanged', { count: files })}
      </span>
      <span className="delta">
        <span className="add">+{additions}</span>
        <span className="del">−{deletions}</span>
      </span>
      <span
        className="diffbar"
        role="img"
        aria-label={t('review.stats.bar', { added: String(additions), removed: String(deletions) })}
      >
        <i style={{ width: `${pct}%` }} />
      </span>
    </span>
  )
}
