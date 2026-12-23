// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export function UserQuote({ text }: { text: string }) {
  return (
    <blockquote className="pc-quote">
      <span className="q-text">{text}</span>
    </blockquote>
  )
}
