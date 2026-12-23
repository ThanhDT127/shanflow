// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement>

const base = { width: '1em', height: '1em', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 16 16' } as const

export const Mic = (p: P) => (
  <svg {...base} {...p}>
    <rect x="5.5" y="1.5" width="5" height="8.5" rx="2.5" />
    <path d="M3 7.5a5 5 0 0 0 10 0M8 12.5v2" />
  </svg>
)
export const MicOff = (p: P) => (
  <svg {...base} {...p}>
    <path d="M10.5 6.5V4a2.5 2.5 0 0 0-5 0v3.5M3 7.5a5 5 0 0 0 8.5 3.5M13 7.5c0 .6-.1 1.1-.3 1.6M8 12.5v2M2 2l12 12" />
  </svg>
)
