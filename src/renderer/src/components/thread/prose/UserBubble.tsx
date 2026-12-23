// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment } from 'react'
import type { TerminalOutputPart } from '@shared/protocol'
import type { ComposerDoc } from '../../../store/types'
import { quoted } from '../../lib/user-wire'
import { FoldedToken } from './FoldedToken'
import { SentDoc } from './SentDoc'
import { UserMarkdown } from './UserMarkdown'
import { loneToken, splitAtTokens, type UserToken } from './userTokens'

interface BubbleProps {
  text: string
  terminals?: TerminalOutputPart[] | undefined
  doc?: ComposerDoc | undefined
  tokens?: UserToken[] | undefined
  raw?: boolean | undefined
}

export function UserBubble({ text, terminals = [], doc, tokens = [], raw }: BubbleProps) {
  if (raw) return <TypedText text={text} tokens={tokens} />
  return doc ? (
    <SentDoc doc={doc} terminals={terminals} />
  ) : (
    <UserMarkdown text={text} tokens={tokens} terminals={terminals} />
  )
}

function TypedText({ text, tokens }: { text: string; tokens: UserToken[] }) {
  return text.split('\n\n').map((run, i) => {
    const lone = tokens[loneToken(run) ?? -1]
    return (
      <p className="ut-p" key={i}>
        {lone?.k === 'quote'
          ? quoted(lone.text)
          : splitAtTokens(run).map((part, j) => (
              <Fragment key={j}>
                {typeof part === 'number' ? <FoldedToken token={tokens[part] as UserToken} /> : part}
              </Fragment>
            ))}
      </p>
    )
  })
}
