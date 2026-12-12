// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { StartAnswer, StartChoice, StartProposal, StartRecord, StartSetup } from '@shared/protocol'
import { useStore } from '../../../store'
import { DcHead, DecisionCard, withoutCodeMarks } from './DecisionCard'
import { StartFacts, UnavailableLine } from './StartFacts'
import { StartRecordLine } from './StartRecords'
import { reviewTitle, useStartAnswers, type StartGateItem } from './StartShared'
import { keyTip } from './approval-copy'
import { cardChoice, cardKeys } from './card-keys'
import { initialSetup, worktreeAside } from './start-setup'
import { UnattendedLine } from './UnattendedLine'
import type { MessageKey } from '@shared/i18n'
import { getT, useT } from '../../../i18n'
import { Button } from '../../controls'

const ANSWERED: Record<StartRecord['verb'], MessageKey> = {
  started: 'thread.start.started',
  here: 'thread.start.doingHere',
  'not-started': 'thread.start.skipped'
}

export function StartDeck({ item }: { item: StartGateItem }) {
  const t = useT()
  const models = useStore((s) => s.supportedModels)
  const [setups] = useState<Record<number, StartSetup>>(() =>
    Object.fromEntries(item.tasks.map((t) => [t.index, initialSetup(t, models)]))
  )
  const { busy, send } = useStartAnswers(item)
  if (item.status !== 'pending')
    return item.tasks.map((t) => (
      <StartRecordLine
        key={t.index}
        record={item.decided[t.index] ?? { index: t.index, title: t.title, verb: 'not-started' }}
        at={item.decidedAt[t.index]}
      />
    ))
  const left = item.tasks.filter((t) => !item.decided[t.index])
  const answer = (index: number, choice: StartChoice): StartAnswer =>
    choice === 'start' ? { index, choice, setup: setups[index] } : { index, choice }
  const n = item.tasks.length
  const aside = worktreeAside(item.tasks.filter((t) => setups[t.index]?.folder === 'worktree').length)
  return (
    <DecisionCard className="start" aria-label={t('thread.start.deckLabel')} {...cardKeys()}>
      <DcHead kind="nest" after={aside && <span className="aside">{aside}</span>}>
        {t('thread.start.deckTitle', { count: n })}
      </DcHead>
      <div className="dc-items">
        {item.tasks.map((t) => (
          <DeckRow
            key={t.index}
            proposal={t}
            setup={setups[t.index] ?? t.plan}
            decided={item.decided[t.index]}
            busy={busy}
            onAnswer={(c) => send([answer(t.index, c)])}
          />
        ))}
      </div>
      <UnattendedLine requestId={item.requestId} safe={t('thread.start.notStarted')} />
      <div className="dc-acts">
        <Button
          variant="primary"
          disabled={busy}
          {...keyTip(1, t('thread.start.eachOwn'))}
          {...cardChoice(1)}
          onClick={() => send(left.map((p) => answer(p.index, 'start')))}
        >
          {startAllLabel(left.length, n)}
        </Button>
        <Button
          disabled={busy}
          {...keyTip(2, t(left.length === 1 ? 'common.cancel' : 'thread.start.cancelAll'))}
          {...cardChoice(2, 'safe')}
          onClick={() => send(left.map((p) => answer(p.index, 'decline')))}
        >
          {t(left.length === 1 ? 'common.cancel' : 'thread.start.cancelAll')}
        </Button>
      </div>
    </DecisionCard>
  )
}

function startAllLabel(left: number, total: number): string {
  const t = getT()
  if (left === total) return t('thread.start.all', { total: String(total) })
  return left === 1 ? t('thread.start.lastOne') : t('thread.start.others', { left: String(left) })
}

interface DeckRowProps {
  proposal: StartProposal
  setup: StartSetup
  decided: StartRecord | undefined
  busy: boolean
  onAnswer: (choice: StartChoice) => void
}

function DeckRow({ proposal, setup, decided, busy, onAnswer }: DeckRowProps) {
  const t = useT()
  return (
    <div className="dc-it">
      <div className="row1">
        {proposal.title}
        <span className="kind" data-tip={reviewTitle(proposal)}>
          {t('thread.start.kind', { kind: proposal.kind })}
        </span>
        <span className="ia">
          {decided ? (
            <span className="st">{t(ANSWERED[decided.verb])}</span>
          ) : (
            <>
              <button type="button" disabled={busy} onClick={() => onAnswer('start')}>
                {t('thread.start.start')}
              </button>
              <button type="button" disabled={busy} onClick={() => onAnswer('here')}>
                {t('thread.start.doHere')}
              </button>
              <button type="button" disabled={busy} onClick={() => onAnswer('decline')}>
                {t('thread.start.skip')}
              </button>
            </>
          )}
        </span>
      </div>
      <div className="brief" data-tip={withoutCodeMarks(proposal.brief)}>
        {withoutCodeMarks(proposal.brief)}
      </div>
      <StartFacts proposal={proposal} setup={setup} />
      <UnavailableLine proposal={proposal} />
    </div>
  )
}
