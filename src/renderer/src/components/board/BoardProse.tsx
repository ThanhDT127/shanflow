// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode, Ref } from 'react'
import type { BoardNamed } from '@shared/protocol'
import { boardFileName } from '@shared/board/board-outputs'
import { useT } from '../../i18n'
import { cx } from '../controls/Button'
import { FileTypeIcon } from '../icons/fileType'
import { activateProps } from '../lib/activate'
import { ThreadLink } from '../thread/prose/ThreadLink'
import { useBoardHost } from './board-host'
import { boardProseLinks, useBoardNamed, type BoardProseLink } from './board-prose-links'

export interface BoardProseProps {
  text: string
  className?: string | undefined
  ref?: Ref<HTMLDivElement> | undefined
}

function ProseLink({ link, text }: { link: BoardProseLink; text: string }) {
  const t = useT()
  const host = useBoardHost()
  switch (link.kind) {
    case 'web':
      return <ThreadLink href={link.href}>{text}</ThreadLink>
    case 'file':
      return (
        <span className="fref" {...activateProps(() => host.openFile(link.path))} data-tip={link.raw}>
          <FileTypeIcon name={link.path} />
          <span className="n">{boardFileName(link.raw)}</span>
        </span>
      )
    case 'commit':
      return (
        <span className="bdi-ref" {...activateProps(() => host.openChange({ commit: link.commit }))} data-tip={t('board-item.output.openCommit')}>
          {text}
        </span>
      )
  }
}

function Paragraph({ text, named }: { text: string; named: readonly BoardNamed[] }) {
  const parts: ReactNode[] = []
  let at = 0
  for (const link of boardProseLinks(text, named)) {
    parts.push(text.slice(at, link.start), <ProseLink key={link.start} link={link} text={text.slice(link.start, link.end)} />)
    at = link.end
  }
  return (
    <p>
      {parts}
      {text.slice(at)}
    </p>
  )
}

export function BoardProse({ text, className, ref }: BoardProseProps) {
  const named = useBoardNamed(text)
  return (
    <div ref={ref} className={cx('bdi-rd', className)}>
      {text.split(/\n{2,}/).map((paragraph, i) => (
        <Paragraph key={i} text={paragraph} named={named} />
      ))}
    </div>
  )
}
