// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { SmartRunView } from '@shared/protocol'
import { Facts } from '../lib/FactDot'
import { stateWord } from './meta'
import { runDisabledReason, runVerb } from './runMeta'
import { AddrHost, OpenMark, pendingWord, type RunPending } from './SmartRunRowView'
import { HEAD_MARK, HeadButton, HeadEdits, RUN_MARK } from '../dock/terminal/ItemHead'
import { useT } from '../../i18n'

export function RunHeadState({
  run,
  pending,
  className,
  onOpenAddress
}: {
  run: SmartRunView
  pending: RunPending | undefined
  className: string
  onOpenAddress: (url: string) => void
}): React.JSX.Element | null {
  const t = useT()
  if (pending) return <span className={className}>{pendingWord(pending)}</span>
  const word = stateWord(run)
  if (!word) return null
  const tone = `${className} ${word.tone}`
  if (word.address)
    return (
      <button className={`${tone} addr`} data-tip={t('composer.run.openAddress', { host: word.address.host })} onClick={() => onOpenAddress(word.address!.url)}>
        <AddrHost host={word.address.host} />
        <OpenMark />
      </button>
    )
  return (
    <span className={tone}>
      <Facts text={word.text} />
    </span>
  )
}

export interface RunHeadHandlers {
  onRun: () => void
  onStop: () => void
}

export function RunHeadButtons({
  run,
  pending,
  runWaiting,
  handlers
}: {
  run: SmartRunView
  pending: RunPending | undefined
  runWaiting?: string | undefined
  handlers: RunHeadHandlers
}): React.JSX.Element {
  const t = useT()
  const busy = pending != null
  const reason = runDisabledReason(run) ?? runWaiting ?? null
  return run.status !== 'running' ? (
    <HeadButton label={runVerb(run)} tone="run" tip={reason} last disabled={busy || reason != null} onClick={handlers.onRun}>
      {RUN_MARK.play}
    </HeadButton>
  ) : (
    <HeadButton label={t('common.stop')} tone="stop" last disabled={busy} onClick={handlers.onStop}>
      {RUN_MARK.stop}
    </HeadButton>
  )
}

export function RunEdits({ onEdit, onRemove }: { onEdit: () => void; onRemove?: (() => void) | undefined }): React.JSX.Element {
  const t = useT()
  return (
    <HeadEdits>
      <HeadButton label={t('composer.run.edit')} onClick={onEdit}>
        {HEAD_MARK.edit}
      </HeadButton>
      {onRemove && (
        <HeadButton label={t('common.remove')} onClick={onRemove}>
          {HEAD_MARK.trash}
        </HeadButton>
      )}
    </HeadEdits>
  )
}
