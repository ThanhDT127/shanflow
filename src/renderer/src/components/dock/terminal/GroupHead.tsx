// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'

export function GroupHead({
  icon,
  label,
  add
}: {
  icon: ReactNode
  label: string
  add?: { label: string; onClick: () => void; disabled?: string | null | undefined; keys?: Record<string, string> } | undefined
}): React.JSX.Element {
  return (
    <div className="t-grp">
      <span className="t-gi" aria-hidden="true">
        {icon}
      </span>
      {label}
      {add && (
        <button
          className="grp-new"
          aria-label={add.label}
          data-tip={add.disabled ?? add.label}
          disabled={add.disabled != null}
          {...(add.disabled ? {} : add.keys)}
          onClick={add.onClick}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" />
          </svg>
        </button>
      )}
    </div>
  )
}
