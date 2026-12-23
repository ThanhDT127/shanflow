// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { TimelinePoint, TimelinePointFile } from './contract'
import { GitWord, gitClass, gitMarkOf } from '../../components/lib/gitStatus'
import { dirLabel } from '../reader/ReaderBar'
import { useT } from '../../i18n'

export function shownFile(point: TimelinePoint, pick: { pointId: string; path: string } | null): string | null {
  return pick?.pointId === point.pointId ? pick.path : (point.files[0]?.path ?? null)
}

function FileName({ name, className }: { name: string; className: string }): React.JSX.Element {
  const dot = name.lastIndexOf('.')
  if (dot <= 0) return <span className={className}><span className="stem">{name}</span></span>
  return (
    <span className={className}>
      <span className="stem">{name.slice(0, dot)}</span>
      <span className="ext">{name.slice(dot)}</span>
    </span>
  )
}

export function PointFiles({
  files,
  shownPath,
  onOpen,
  onKey
}: {
  files: TimelinePointFile[]
  shownPath: string | null
  onOpen: (path: string) => void
  onKey: (e: React.KeyboardEvent<HTMLElement>, open: () => void) => void
}): React.JSX.Element {
  const t = useT()
  return (
    <div className="tp-files" role="group" aria-label={t('review.tm.pointFiles')}>
      {files.map((f) => {
        const on = f.path === shownPath
        const mark = gitMarkOf(f)
        const dir = dirLabel(f.dir)
        const open = (): void => onOpen(f.path)
        return (
          <div
            key={f.path}
            className={`rfile${on ? ' sel' : ''}${f.changeType === 'D' ? ' del' : ''}`}
            role="option"
            aria-selected={on}
            tabIndex={-1}
            data-tip={f.path}
            data-path={f.path}
            onClick={open}
            onKeyDown={(e) => onKey(e, open)}
          >
            <FileName name={f.fileName} className={mark ? `path ${gitClass(mark)}` : 'path'} />
            <GitWord mark={mark} />
            {f.outside && (
              <span className="fk" data-tip={t('review.file.outsideTip')}>
                {t('review.file.outside')}
              </span>
            )}
            {dir && <span className="fd">{dir}</span>}
            <span className="delta">
              {f.additions > 0 && <span className="plus">+{f.additions}</span>}
              {f.deletions > 0 && <span className="minus">−{f.deletions}</span>}
            </span>
          </div>
        )
      })}
    </div>
  )
}
