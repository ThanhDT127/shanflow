// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { TimelinePoint } from './contract'
import { useDismiss } from '../../components/lib/overlay/useDismiss'
import { FilterField } from '../../components/lib/FilterField'
import {
  sameScope,
  scopeTargets,
  scopeValueLabel,
  type ScopeLevel,
  type TimelineScope
} from './timelineScope'
import type { MessageKey } from '@shared/i18n'
import { useT } from '../../i18n'

const LEVELS: { key: ScopeLevel; label: MessageKey }[] = [
  { key: 'project', label: 'review.tm.level.project' },
  { key: 'folder', label: 'review.tm.level.folder' },
  { key: 'file', label: 'review.tm.level.file' },
  { key: 'session', label: 'review.tm.level.session' }
]

export function TimelineScopePicker({
  points,
  scope,
  onScope,
  tip
}: {
  points: TimelinePoint[]
  scope: TimelineScope
  onScope: (scope: TimelineScope) => void
  tip?: string | undefined
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [level, setLevel] = useState<ScopeLevel>(scope.kind)
  const [query, setQuery] = useState('')
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    setLevel(scope.kind)
    setQuery('')
  }, [open, scope.kind])

  useDismiss(open, wrapRef, () => setOpen(false))

  const q = query.trim().toLowerCase()
  const targets = useMemo(
    () =>
      scopeTargets(points, level, t).filter(
        (x) => !q || x.name.toLowerCase().includes(q) || x.sub.toLowerCase().includes(q)
      ),
    [points, level, q, t]
  )

  return (
    <div className={`tm-scope-wrap${open ? ' open' : ''}`} ref={wrapRef}>
      <button
        className="tm-scope"
        aria-haspopup="menu"
        aria-expanded={open}
        data-tip={tip ?? t('review.tm.scope')}
        onClick={() => setOpen((o) => !o)}
      >
        <svg className="ts-clock" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5}>
          <path d="M8 5v3l2 1.5" />
          <path d="M13.7 8A5.7 5.7 0 1 1 8 2.3c2.3 0 4.2 1.3 5.1 3.2" />
          <path d="M13.5 2.5v3h-3" />
        </svg>
        <span className="ts-val">{scopeValueLabel(scope, t)}</span>
        <svg className="ts-caret" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <path d="M4.5 6.5 8 9.5l3.5-3" />
        </svg>
      </button>
      {open && (
        <div className="tm-scope-menu" role="menu">
          <div className="ts-levels" role="tablist">
            {LEVELS.map((l) => (
              <button
                key={l.key}
                className={level === l.key ? 'on' : ''}
                role="tab"
                aria-selected={level === l.key}
                onClick={() => {
                  setLevel(l.key)
                  setQuery('')
                }}
              >
                {t(l.label)}
              </button>
            ))}
          </div>
          {level !== 'project' && (
            <FilterField
              icon
              className="branch-search"
              value={query}
              placeholder={t('review.tm.filter.placeholder')}
              aria-label={t('review.tm.filter.label')}
              autoFocus
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
          <div className="ts-list">
            {targets.map((x) => {
              const sel = sameScope(x.scope, scope)
              return (
                <button
                  key={`${x.scope.kind}:${x.name}:${x.sub}`}
                  className={`ts-opt${sel ? ' on' : ''}`}
                  role="menuitemradio"
                  aria-checked={sel}
                  onClick={() => {
                    setOpen(false)
                    onScope(x.scope)
                  }}
                >
                  <svg className="tick" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={1.6}>
                    <path d="M2 6.5L4.8 9 10 3.5" />
                  </svg>
                  <span className="ts-name">{x.name}</span>
                  <span className="ts-sub">{x.sub}</span>
                </button>
              )
            })}
            {targets.length === 0 && <div className="ts-empty">{t('review.tm.noMatches')}</div>}
          </div>
        </div>
      )}
    </div>
  )
}
