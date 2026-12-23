// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export const BOARD_GLYPH = (
  <>
    <rect x="2" y="2" width="12" height="12" rx="1.4" />
    <path d="M5.3 4.7v4.6M8 4.7v2.6M10.7 4.7v6" />
  </>
)

export function BoardGlyph() {
  return (
    <svg className="act-tool" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} aria-hidden="true">
      {BOARD_GLYPH}
    </svg>
  )
}
