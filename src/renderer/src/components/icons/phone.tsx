// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SVGProps } from 'react'

export const PhoneMark = (p: SVGProps<SVGSVGElement>) => (
  <svg width="1em" height="1em" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" {...p}>
    <rect x="4" y="1.6" width="8" height="12.8" rx="1.8" />
    <path d="M6.6 12.4h2.8" />
  </svg>
)

export const MobileMark = (p: SVGProps<SVGSVGElement>) => (
  <svg width="1em" height="1em" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" {...p}>
    <rect x="4" y="1.6" width="8" height="12.8" rx="1.8" />
    <path d="M5.9 8.2h.5c.6 0 .7-1.3 1.2-1.3.6 0 1 2.6 1.6 2.6.5 0 .6-1.3 1.2-1.3h.2" strokeWidth={1.3} />
  </svg>
)
