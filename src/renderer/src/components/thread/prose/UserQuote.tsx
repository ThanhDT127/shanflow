// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { MarkdownText } from '../MarkdownText'
import type { UserToken } from './userTokens'

const LONE_TOKEN = /(?:^|\n\n)\uE000(\d+)\uE001(?=\n\n|$)/

export function QuotedMarkdown({ text, tokens }: { text: string; tokens: UserToken[] }) {
  return text.split(LONE_TOKEN).map((part, i) =>
    i % 2 ? (
      <UserQuote key={i} text={(tokens[Number(part)] as UserToken & { text: string }).text} />
    ) : (
      part.trim() && <MarkdownText key={i} text={part.trim()} />
    )
  )
}

export function UserQuote({ text }: { text: string }) {
  return (
    <blockquote className="pc-quote">
      <span className="q-text">{text}</span>
    </blockquote>
  )
}
