// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment } from 'react'
import type { TerminalOutputPart } from '@shared/protocol'
import type { ComposerDoc } from '../../../store/types'
import { SentDoc } from './SentDoc'
import { FoldedToken } from './FoldedToken'
import { loneToken, splitAtTokens, type UserToken } from './userTokens'
import { UserQuote } from './UserQuote'
import { quoted } from '../../lib/user-wire'
import { renderUserText, useMentionPeers, useResolvedPaths } from './renderUserText'

interface BubbleProps {
  text: string
  terminals?: TerminalOutputPart[] | undefined
  doc?: ComposerDoc | undefined
  tokens?: UserToken[] | undefined
  raw?: boolean | undefined
}

export function UserBubble({ text, terminals, doc, tokens, raw }: BubbleProps) {
  return doc && !raw ? (
    <SentDoc doc={doc} terminals={terminals} />
  ) : (
    <TextBubble text={text} terminals={terminals} tokens={tokens} raw={raw} />
  )
}

function TextBubble({ text, terminals, tokens = [], raw }: BubbleProps) {
  const resolved = useResolvedPaths(text)
  const peers = useMentionPeers()
  return (
    <>
      {text.split('\n\n').map((run, i) => {
        const lone = tokens[loneToken(run) ?? -1]
        if (lone?.k === 'quote')
          return raw ? (
            <p className="ut-p" key={i}>
              {quoted(lone.text)}
            </p>
          ) : (
            <UserQuote key={i} text={lone.text} />
          )
        return (
          <p className="ut-p" key={i}>
            {splitAtTokens(run).map((part, j) => (
              <Fragment key={j}>
                {typeof part === 'number' ? (
                  <FoldedToken token={tokens[part] as UserToken} />
                ) : raw ? (
                  part
                ) : (
                  renderUserText(part, resolved, peers, terminals)
                )}
              </Fragment>
            ))}
          </p>
        )
      })}
    </>
  )
}
