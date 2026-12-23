// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { memo } from 'react'
import { OkTick, ToolMark } from '../../icons'
import { FactDot } from '../../lib/FactDot'
import { FailMark } from '../actions/StatusMarks'
import { LivePhrase, VerbTarget } from '../actions/VerbTarget'
import type { ActionItem } from '../units'
import { useT } from '../../../i18n'
import { BoardShowLink } from './BoardItemChip'
import { boardRowFacts } from './board-row-facts'
import { boardRowWords } from './board-row-words'

function BoardDoneLine({ item }: { item: ActionItem }) {
  const t = useT()
  const facts = boardRowFacts(item.card.tool, item.output)
  if (!facts) return <BoardFailedLine item={item} />
  const words = boardRowWords(t, facts)
  return (
    <>
      <span className={words.wraps ? 'act-target bdt-line bdt-wraps' : 'act-target bdt-line'}>
        {words.sentence}
        {words.tail && (
          <>
            <FactDot />
            <span className={words.need ? 'bdt-tail need' : 'bdt-tail'}>{words.tail}</span>
          </>
        )}
        {words.showItem !== undefined && <BoardShowLink itemNumber={words.showItem ?? undefined} />}
      </span>
      <span className="act-status">
        <OkTick />
      </span>
    </>
  )
}

function BoardFailedLine({ item }: { item: ActionItem }) {
  const t = useT()
  return (
    <>
      <VerbTarget verb={t('board.title')} text={item.card.subtitle} />
      <FailMark output={item.output || item.card.resultLabel || ''} />
    </>
  )
}

export const BoardToolRow = memo(function BoardToolRow({ item }: { item: ActionItem }) {
  const t = useT()
  const { card } = item
  return (
    <div className="act bdt-row">
      <div className="act-h">
        <ToolMark kind={card.kind} tool={card.tool} />
        {card.status === 'running' ? (
          <LivePhrase verb={t('board.title')} anchor={false} text={card.subtitle} />
        ) : card.status === 'error' ? (
          <BoardFailedLine item={item} />
        ) : (
          <BoardDoneLine item={item} />
        )}
      </div>
    </div>
  )
})
