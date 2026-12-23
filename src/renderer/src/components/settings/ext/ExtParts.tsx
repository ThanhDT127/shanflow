// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { useT } from '../../../i18n'
import { FilterField } from '../../lib/FilterField'
import { onFilterEscape } from '../../lib/overlay/escape'

export function ExtToolbar({
  filter,
  onFilter,
  placeholder,
  children
}: {
  filter: string
  onFilter: (q: string) => void
  placeholder: string
  children?: ReactNode
}) {
  return (
    <div className="sx-tbar">
      <FilterField
        icon
        placeholder={placeholder}
        aria-label={placeholder}
        value={filter}
        onChange={(e) => onFilter(e.target.value)}
        onClear={() => onFilter('')}
        onKeyDown={onFilterEscape(filter, () => onFilter(''))}
      />
      {children}
    </div>
  )
}

export function ExtNote({ children }: { children: ReactNode }) {
  return <p className="sx-note">{children}</p>
}

export function ExtGroup({
  heading,
  count,
  right,
  foot,
  dim,
  children
}: {
  heading: ReactNode
  count?: string | number | undefined
  right?: ReactNode
  foot?: string | undefined
  dim?: boolean | undefined
  children: ReactNode
}) {
  return (
    <div className={`sx-g${dim ? ' dim' : ''}`}>
      <div className="sx-gh">
        {heading}
        {count !== undefined && <span className="sx-gh-c">{count}</span>}
        {right && <span className="sx-gh-r">{right}</span>}
      </div>
      <div className="sx-box">{children}</div>
      {foot && <div className="sx-foot">{foot}</div>}
    </div>
  )
}

export function FromPlugins({ children }: { children: ReactNode }) {
  const t = useT()
  return (
    <>
      <div className="sx-from">{t('settings.ext.fromPlugins')}</div>
      {children}
    </>
  )
}

export function ExtHeadBox({ title, sub, children }: { title: string; sub?: string | undefined; children: ReactNode }) {
  return (
    <div className="sx-g" data-find="">
      <div className="sx-box sx-head">
        <div className="sx-head-t">
          <b>{title}</b>
          {sub && <span>{sub}</span>}
        </div>
        {children}
      </div>
    </div>
  )
}

export function ExtEmpty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="sx-empty">
      <b>{title}</b>
      {children}
    </div>
  )
}
