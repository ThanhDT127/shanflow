// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment, useEffect, useRef, useState } from 'react'
import type { BranchInfo } from '@shared/protocol'
import { FilterField } from '../components/lib/FilterField'
import { tipAgo } from '../components/changes/BranchMenu'
import { isComposing } from '../components/lib/keyboard'
import { getT, useT } from '../i18n'

function branchMeta(b: BranchInfo): string {
  if (b.isDefault) return getT()('files.branch.default')
  if (b.current) return getT()('files.branch.current')
  return tipAgo(b.lastCommitAt)
}

function Name({ name, q }: { name: string; q: string }): React.JSX.Element {
  const at = q ? name.toLowerCase().indexOf(q) : -1
  if (at < 0) return <span className="n">{name}</span>
  return (
    <span className="n">
      {name.slice(0, at)}
      <mark>{name.slice(at, at + q.length)}</mark>
      {name.slice(at + q.length)}
    </span>
  )
}

export function BranchPicker({ path, onPick }: { path: string; onPick: (branch: string) => void }): React.JSX.Element {
  const t = useT()
  const [branches, setBranches] = useState<BranchInfo[] | null>(null)
  const [query, setQuery] = useState('')
  const [hot, setHot] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let live = true
    window.api
      .listBranchesAt(path)
      .then((b) => live && setBranches(b))
      .catch(() => live && setBranches([]))
    return () => {
      live = false
    }
  }, [path])

  const q = query.trim().toLowerCase()
  const hits = (branches ?? []).filter((b) => b.name.toLowerCase().includes(q))
  useEffect(() => setHot(0), [q])
  useEffect(() => {
    listRef.current?.querySelector('.bp-row.hot')?.scrollIntoView?.({ block: 'nearest' })
  }, [hot])

  const onKey = (e: React.KeyboardEvent): void => {
    if (isComposing(e)) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      e.stopPropagation()
      const step = e.key === 'ArrowDown' ? 1 : -1
      setHot((h) => Math.max(0, Math.min(hits.length - 1, h + step)))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      e.stopPropagation()
      const b = hits[hot]
      if (b) onPick(b.name)
    }
  }

  const firstRemote = hits.findIndex((b) => b.remote)
  return (
    <div className="bp" onKeyDown={(e) => e.key !== 'Escape' && e.stopPropagation()}>
      <FilterField
        icon
        className="bp-find"
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={onKey}
        placeholder={t('files.branch.find.placeholder')}
        aria-label={t('files.branch.find.label')}
      />
      <div className="bp-list" ref={listRef} role="listbox" aria-label={t('files.branch.list')}>
        {branches == null ? (
          <div className="bp-none">{t('files.branch.loading')}</div>
        ) : hits.length === 0 ? (
          <div className="bp-none">{t('files.branch.none')}</div>
        ) : (
          hits.map((b, i) => (
            <Fragment key={b.name}>
              {i === firstRemote && <div className="bp-lbl">{t('files.branch.remote')}</div>}
              <div
                className={`bp-row${i === hot ? ' hot' : ''}`}
                role="option"
                aria-selected={i === hot}
                onMouseEnter={() => setHot(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onPick(b.name)}
              >
                <Name name={b.name} q={q} />
                <span className="m">{branchMeta(b)}</span>
              </div>
            </Fragment>
          ))
        )}
      </div>
    </div>
  )
}
