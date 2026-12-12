// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { KeyboardEvent } from 'react'
import { FilterField } from '../lib/FilterField'
import { useT } from '../../i18n'

const FILTER_PAST = 6

export const filterHit = (query: string, name: string): boolean => name.toLowerCase().includes(query.trim().toLowerCase())

export type ListKind = 'branch' | 'worktree'

export function ListHead({ label, kind, rows, query, onQuery }: {
  label: string
  kind: ListKind
  rows: number
  query: string
  onQuery(query: string): void
}) {
  const t = useT()
  if (rows <= FILTER_PAST) return <div className="bp-lbl">{label}</div>
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key !== 'Escape' || !query) return
    e.preventDefault()
    e.stopPropagation()
    onQuery('')
  }
  return (
    <div className="bp-find">
      <FilterField
        value={query}
        placeholder={t('chrome.list.filterPlaceholder', { kind })}
        aria-label={t('chrome.list.filter', { kind })}
        onChange={(e) => onQuery(e.target.value)}
        onKeyDown={onKeyDown}
      />
    </div>
  )
}

export function NoMatch({ kind, query }: { kind: ListKind; query: string }) {
  const t = useT()
  return <div className="bp-empty">{t('chrome.list.noMatch', { kind, query: query.trim() })}</div>
}
