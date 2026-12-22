// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export type BoardItemGlyphKind = 'commit' | 'branch' | 'build' | 'tests' | 'chevron'

export function BoardItemGlyph({ kind }: { kind: BoardItemGlyphKind }): React.JSX.Element {
  const path = {
    commit: (
      <>
        <circle cx="8" cy="8" r="2.4" />
        <path d="M1.5 8h4.1M10.4 8h4.1" />
      </>
    ),
    branch: (
      <>
        <circle cx="4.5" cy="3.5" r="1.5" />
        <circle cx="4.5" cy="12.5" r="1.5" />
        <circle cx="11.5" cy="5" r="1.5" />
        <path d="M4.5 5v6M11.5 6.5c0 3-7 2.5-7 4.5" />
      </>
    ),
    build: <path d="M8 1.8l5.6 3.1v6.2L8 14.2l-5.6-3.1V4.9zM2.4 4.9L8 8l5.6-3.1M8 8v6.2" />,
    tests: (
      <>
        <rect x="2.5" y="2.5" width="11" height="11" rx="2" />
        <path d="M5.3 8.2l1.9 1.9 3.6-3.8" />
      </>
    ),
    chevron: <path d="M4.5 6.5L8 10l3.5-3.5" />
  }[kind]
  return (
    <svg className={`bdi-g ${kind}`} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {path}
    </svg>
  )
}
