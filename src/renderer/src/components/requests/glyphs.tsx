// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import type { RequestState } from '@shared/protocol'

const G = ({ className, children }: { className?: string; children: ReactNode }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)

const OPEN = (
  <>
    <circle cx="18" cy="18" r="3" />
    <circle cx="6" cy="6" r="3" />
    <path d="M13 6h3a2 2 0 0 1 2 2v7M6 9v12" />
  </>
)

const SHAPES: Record<RequestState, ReactNode> = {
  open: OPEN,
  draft: (
    <>
      <circle cx="18" cy="18" r="3" />
      <circle cx="6" cy="6" r="3" />
      <path d="M18 6V5M18 11v-1M6 9v12" />
    </>
  ),
  merged: (
    <>
      <circle cx="18" cy="18" r="3" />
      <circle cx="6" cy="6" r="3" />
      <path d="M6 21V9a9 9 0 0 0 9 9" />
    </>
  ),
  closed: (
    <>
      <circle cx="6" cy="6" r="3" />
      <circle cx="18" cy="18" r="3" />
      <path d="M6 9v12M21 3l-6 6M21 9l-6-6M18 11.5V15" />
    </>
  )
}

export const RequestGlyph = () => <G>{OPEN}</G>

export const StateGlyph = ({ state }: { state: RequestState | undefined }) => (
  <G className={state === 'open' ? 'rq-g open' : 'rq-g'}>{SHAPES[state ?? 'open']}</G>
)

export const OutGlyph = () => (
  <G className="rq-out">
    <path d="M7 17 17 7M8 7h9v9" />
  </G>
)

export const ChatGlyph = () => (
  <G>
    <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </G>
)
