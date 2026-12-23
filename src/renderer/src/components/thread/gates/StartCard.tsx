// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { StartChoice, StartProposal } from '@shared/protocol'
import { useStore } from '../../../store'
import { DcHead, DecisionCard } from './DecisionCard'
import { StartBody } from './StartBody'
import { StartDeck } from './StartDeck'
import { StartRecordLine } from './StartRecords'
import { reviewTitle, useStartAnswers, type StartGateItem } from './StartShared'
import { cardKeys } from './card-keys'
import { initialSetup } from './start-setup'
import { UnattendedLine } from './UnattendedLine'
import { useT } from '../../../i18n'

export function StartCard({ item }: { item: StartGateItem }) {
  if (item.status === 'done') return null
  return item.tasks.length > 1 ? <StartDeck item={item} /> : <SingleStart item={item} proposal={item.tasks[0]!} />
}

function SingleStart({ item, proposal }: { item: StartGateItem; proposal: StartProposal }) {
  const t = useT()
  const models = useStore((s) => s.supportedModels)
  const [setup, setSetup] = useState(() => initialSetup(proposal, models))
  const { busy, send } = useStartAnswers(item)
  if (item.status !== 'pending') return <ClosedRecord item={item} proposal={proposal} />
  const answer = (choice: StartChoice): void =>
    send([choice === 'start' ? { index: proposal.index, choice, setup } : { index: proposal.index, choice }])
  return (
    <DecisionCard className="start" aria-label={t('thread.start.label')} {...cardKeys()}>
      <DcHead
        kind="nest"
        after={
          <span className="aside" data-tip={reviewTitle(proposal)}>
            {t('thread.start.kind', { kind: proposal.kind })}
          </span>
        }
      >
        {t('thread.start.title', { title: proposal.title })}
      </DcHead>
      <StartBody proposal={proposal} setup={setup} onSetup={setSetup} busy={busy} decline={t('common.cancel')} onAnswer={answer}>
        <UnattendedLine requestId={item.requestId} safe={t('thread.start.notStarted')} />
      </StartBody>
    </DecisionCard>
  )
}

function ClosedRecord({ item, proposal }: { item: StartGateItem; proposal: StartProposal }) {
  const record = item.decided[proposal.index] ?? {
    index: proposal.index,
    title: proposal.title,
    verb: 'not-started' as const
  }
  return <StartRecordLine record={record} at={item.decidedAt[proposal.index]} />
}
