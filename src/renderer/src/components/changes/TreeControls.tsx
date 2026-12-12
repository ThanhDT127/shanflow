// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef } from 'react'
import { FilterField } from '../lib/FilterField'
import { isComposing } from '../lib/keyboard'
import { useT } from '../../i18n'

export type FileView = 'flat' | 'folder'

export function TreeControls({
  view,
  onView,
  folders,
  filter,
  untracked
}: {
  view: FileView
  onView: (v: FileView) => void
  folders: {
    canCollapse: boolean
    canExpand: boolean
    onCollapse: () => void
    onExpand: () => void
    show: boolean
  }
  filter: { open: boolean; query: string; setQuery: (v: string) => void; onOpen: () => void; close: () => void }
  untracked: { has: boolean; hidden: boolean; toggle: () => void }
}): React.JSX.Element {
  const t = useT()
  const btn = useRef<HTMLButtonElement>(null)
  const refocus = useRef(false)
  useEffect(() => {
    if (filter.open || !refocus.current) return
    refocus.current = false
    btn.current?.focus()
  }, [filter.open])
  const close = (returnFocus: boolean): void => {
    refocus.current = returnFocus
    filter.close()
  }
  return (
    <div className="tree-view-row">
      <div className="seg tree-view" role="group" aria-label={t('review.tree.view')}>
        <button
          className={view === 'folder' ? 'on' : ''}
          aria-pressed={view === 'folder'}
          data-tip={t('review.tree.folder')}
          aria-label={t('review.tree.folder')}
          onClick={() => onView('folder')}
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.35} strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 4.6h4l1.4 1.6H14v7.2H2z" />
          </svg>
        </button>
        <button
          className={view === 'flat' ? 'on' : ''}
          aria-pressed={view === 'flat'}
          data-tip={t('review.tree.flat')}
          aria-label={t('review.tree.flat')}
          onClick={() => onView('flat')}
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round">
            <path d="M2.7 4.5h10.6M2.7 8h10.6M2.7 11.5h10.6" />
          </svg>
        </button>
      </div>
      {filter.open ? (
        <FilterField
          icon
          className="tree-filter"
          autoFocus
          value={filter.query}
          placeholder={t('review.tree.filter.placeholder')}
          aria-label={t('review.tree.filter.label')}
          onChange={(e) => filter.setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Escape' || isComposing(e)) return
            e.preventDefault()
            e.stopPropagation()
            close(true)
          }}
          onClear={() => close(true)}
          onBlur={() => !filter.query.trim() && close(false)}
        />
      ) : (
        <div className="tree-tools">
          {untracked.has && (
            <button
              className="tree-collapse untracked-btn"
              aria-pressed={untracked.hidden}
              data-tip={untracked.hidden ? t('review.tree.showUntracked') : t('review.tree.hideUntracked')}
              aria-label={untracked.hidden ? t('review.tree.showUntrackedLabel') : t('review.tree.hideUntrackedLabel')}
              onClick={untracked.toggle}
            >
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 2h5l3 3v9H4z" />
                <path d="M6.3 9.3h3.4M8 7.6v3.4" />
                <path className="uf-slash" d="M2.6 13.4 13.4 2.6" />
              </svg>
            </button>
          )}
          <button
            ref={btn}
            className="tree-collapse tree-filter-btn"
            data-tip={t('review.tree.filter.tip')}
            aria-label={t('review.tree.filter.label')}
            onClick={filter.onOpen}
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
              <circle cx="7" cy="7" r="4.3" />
              <path d="M10.2 10.2 14 14" />
            </svg>
          </button>
          {folders.show && (
            <>
              <button
                className="tree-collapse tree-fold"
                data-tip={t('review.tree.collapse')}
                aria-label={t('review.tree.collapse')}
                disabled={!folders.canCollapse}
                onClick={folders.onCollapse}
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 3l4 3 4-3M4 13l4-3 4 3" />
                </svg>
              </button>
              <button
                className="tree-collapse tree-unfold"
                data-tip={t('review.tree.expand')}
                aria-label={t('review.tree.expand')}
                disabled={!folders.canExpand}
                onClick={folders.onExpand}
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 6l4-3 4 3M4 10l4 3 4-3" />
                </svg>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
