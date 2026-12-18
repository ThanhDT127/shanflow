// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export type RowMark = 'run' | 'idle' | 'stop' | 'ok' | 'fail' | 'wait'

export function RowState({ mark }: { mark: RowMark }): React.JSX.Element {
  return (
    <span className={`t-ic st-${mark}`} aria-hidden="true">
      {mark === 'wait' ? <span className="rt-spin" /> : <svg viewBox="0 0 16 16">{shape(mark)}</svg>}
    </span>
  )
}

function shape(mark: Exclude<RowMark, 'wait'>): React.JSX.Element {
  switch (mark) {
    case 'run':
      return <circle cx="8" cy="8" r="4" fill="currentColor" />
    case 'idle':
      return <circle cx="8" cy="8" r="3.6" fill="none" stroke="currentColor" strokeWidth={1.5} />
    case 'stop':
      return <rect x="4.5" y="4.5" width="7" height="7" rx="1.2" fill="currentColor" />
    case 'ok':
      return <path d="M3.5 8.4l3 3 6-6.8" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    case 'fail':
      return <path d="M4.8 4.8l6.4 6.4M11.2 4.8l-6.4 6.4" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" />
  }
}

export function NameState({ mark }: { mark: RowMark }): React.JSX.Element | null {
  if (mark === 'idle' || mark === 'stop') return null
  if (mark === 'wait') return <span className="n-st st-wait rt-spin" aria-hidden="true" />
  return (
    <span className={`n-st st-${mark}`} aria-hidden="true">
      {mark === 'run' ? null : <svg viewBox="0 0 16 16">{shape(mark)}</svg>}
    </span>
  )
}
