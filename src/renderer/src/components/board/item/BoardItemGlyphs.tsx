// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export type BoardItemGlyphKind = 'commit' | 'branch' | 'build' | 'tests' | 'pull_request' | 'link'

export function BoardItemGlyph({ kind }: { kind: BoardItemGlyphKind }): React.JSX.Element {
  const path = {
    commit: (
      <>
        <circle cx="8" cy="8" r="2.6" />
        <path d="M1.5 8h3.9M10.6 8h3.9" />
      </>
    ),
    branch: (
      <>
        <circle cx="4.5" cy="3.8" r="1.7" />
        <circle cx="4.5" cy="12.2" r="1.7" />
        <circle cx="11.5" cy="5" r="1.7" />
        <path d="M4.5 5.5v5M11.5 6.7c0 2.6-3.2 2.4-5.4 4" />
      </>
    ),
    build: <path d="M8 2l5.5 3v6L8 14l-5.5-3V5zM2.5 5L8 8l5.5-3M8 8v6" />,
    tests: <path d="M6 2v4l-3.5 6.5a1 1 0 0 0 .9 1.5h9.2a1 1 0 0 0 .9-1.5L10 6V2M5 2h6" />,
    pull_request: (
      <>
        <circle cx="4.5" cy="4" r="1.7" />
        <circle cx="4.5" cy="12" r="1.7" />
        <circle cx="11.5" cy="12" r="1.7" />
        <path d="M4.5 5.7v4.6M11.5 10.3V7a3 3 0 0 0-3-3H7.2M8.7 2.4L7 4l1.7 1.6" />
      </>
    ),
    link: <path d="M7 9a2.6 2.6 0 0 0 3.7 0l2-2A2.6 2.6 0 0 0 9 3.3l-.8.8M9 7a2.6 2.6 0 0 0-3.7 0l-2 2A2.6 2.6 0 0 0 7 12.7l.8-.8" />
  }[kind]
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {path}
    </svg>
  )
}
