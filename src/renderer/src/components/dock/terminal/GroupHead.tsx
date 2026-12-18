// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'

export function GroupHead({
  label,
  count,
  add
}: {
  label: string
  count: number
  add?: { label: string; icon: ReactNode; onClick: () => void } | undefined
}): React.JSX.Element {
  return (
    <div className="t-grp">
      <b>{label}</b>
      {count > 0 && <span className="t-n">{count}</span>}
      {add && (
        <button className="grp-new" aria-label={add.label} data-tip={add.label} onClick={add.onClick}>
          {add.icon}
        </button>
      )}
    </div>
  )
}

export function NewTerminalRow({
  label,
  disabled,
  keys,
  onNew
}: {
  label: string
  disabled?: string | null | undefined
  keys?: Record<string, string> | undefined
  onNew: () => void
}): React.JSX.Element {
  return (
    <button className="new-row" data-tip={disabled ?? label} disabled={disabled != null} {...(disabled ? {} : keys)} onClick={onNew}>
      <span className="nr-l">{label}</span>
      <span className="nr-plus" aria-hidden="true">
        <svg viewBox="0 0 16 16">
          <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" />
        </svg>
      </span>
    </button>
  )
}

