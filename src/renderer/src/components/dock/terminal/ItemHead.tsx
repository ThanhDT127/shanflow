// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { Trash2 } from '../../icons'

export function ItemHead({
  children,
  end,
  buttons
}: {
  children?: ReactNode
  end: ReactNode
  buttons: ReactNode
}): React.JSX.Element {
  return (
    <div className="item-head">
      {children}
      <span className="ih-acts">
        {end}
        {buttons}
      </span>
    </div>
  )
}

export function HeadEdits({ children }: { children: ReactNode }): React.JSX.Element {
  return <span className="ih-edits">{children}</span>
}

export function HeadButton({
  label,
  keyHint,
  tip,
  last,
  tone,
  disabled,
  onClick,
  children
}: {
  label: string
  keyHint?: string | undefined
  tip?: string | null | undefined
  last?: boolean | undefined
  tone?: 'run' | 'stop' | undefined
  disabled?: boolean | undefined
  onClick: () => void
  children: ReactNode
}): React.JSX.Element {
  return (
    <button
      className={tone ? `ih-btn run-act${tone === 'stop' ? ' stop' : ''}` : 'ih-btn'}
      aria-label={label}
      data-tip={tip ?? label}
      data-key={keyHint}
      data-tip-end={last || undefined}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

const mark = (d: ReactNode, sw = 1.5): React.JSX.Element => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
)

export const RUN_MARK = {
  play: mark(<path d="M4.5 2.8v10.4L13 8z" />, 1.6),
  stop: mark(
    <>
      <rect className="stop-rest" x="4.5" y="4.5" width="7" height="7" rx="1.2" fill="currentColor" stroke="none" />
      <rect className="stop-hover" x="3.6" y="3.6" width="8.8" height="8.8" rx="1.6" />
    </>,
    1.6
  )
}

export const HEAD_MARK = {
  edit: mark(<path d="M10.8 2.8l2.4 2.4L5.6 12.8 2.8 13.2l.4-2.8z" />),
  trash: <Trash2 sw={1.5} />
}
