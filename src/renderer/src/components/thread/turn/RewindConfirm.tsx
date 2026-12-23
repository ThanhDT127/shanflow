// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { capsOf, ENGINE_NAME } from '@shared/engines'
import type { RewindFilesPreview } from '@shared/protocol'
import { useStore, type ThreadItem } from '../../../store'
import { sessionEngineOf } from '../../../store/context-window'
import { useDismiss } from '../../lib/overlay/useDismiss'
import { ladderYield } from '../../lib/overlay/useAppPopover'
import { useConfirmKeys } from '../../lib/overlay/useConfirmKeys'
import { RESTORE_REASON, filesLabel, restoreCounts, rewindModelSwitch, type RestoreBlock } from './rewind-facts'
import { FactDot, Facts } from '../../lib/FactDot'
import { getT, useT } from '../../../i18n'
import { richT } from '../../../i18n/rich'
import { Button } from '../../controls'

export type PopAt = { top: number; right: number }
type Counts = { reverted: number; removed: number }
type Choice = { counts: Counts } | { block: RestoreBlock } | undefined

const api = window.api

const choiceOf = (p: RewindFilesPreview): Choice =>
  p.unavailableReason ? { block: p.unavailableReason } : { counts: restoreCounts(p.files) }

function useRestoreChoice(sid: string, checkpointUuid: string): Choice {
  const supported = useStore((s) => capsOf(sessionEngineOf(s, sid)).restoreFiles)
  const [choice, setChoice] = useState<Choice>(undefined)
  useEffect(() => {
    if (!supported) return
    let live = true
    api.previewRewindFiles(sid, checkpointUuid).then(
      (p) => live && setChoice(choiceOf(p)),
      () => live && setChoice({ block: 'session-not-live' })
    )
    return () => {
      live = false
    }
  }, [supported, sid, checkpointUuid])
  return supported ? choice : { block: 'engine-unsupported' }
}

function useModelNote(sid: string, itemId: string): string | undefined {
  return useStore((s) => {
    const items = s.threads[sid] ?? []
    const idx = items.findIndex((it) => it.id === itemId)
    const current = s.effectiveOptions(sid).model
    const sw = rewindModelSwitch({ items, idx, turnWork: s.turnWork, current, models: s.supportedModels })
    return sw && getT()('thread.rewind.modelNote', { ran: sw.ran, now: sw.now })
  })
}

export function RewindConfirm({
  sid,
  item,
  anchor,
  at,
  onRewind,
  onClose
}: {
  sid: string
  item: Extract<ThreadItem, { role: 'user' }>
  anchor: React.RefObject<HTMLButtonElement | null>
  at: PopAt
  onRewind: (restore?: Counts) => void
  onClose: () => void
}) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const choice = useRestoreChoice(sid, item.checkpointUuid!)
  const modelNote = useModelNote(sid, item.id)
  const engine = useStore((s) => ENGINE_NAME[sessionEngineOf(s, sid)])
  const block = choice && 'block' in choice ? choice.block : undefined
  const reason = block === 'engine-unsupported' ? t('thread.rewind.reason.unsupported', { engine }) : block && RESTORE_REASON[block]
  useDismiss(true, [ref, anchor], onClose, { yieldWhen: ladderYield })
  useConfirmKeys(ref, false)
  useEffect(() => {
    const onScroll = (e: Event): void => {
      if (anchor.current && (e.target as Node).contains(anchor.current)) onClose()
    }
    window.addEventListener('scroll', onScroll, true)
    return () => window.removeEventListener('scroll', onScroll, true)
  }, [anchor, onClose])
  return createPortal(
    <div className="rw-pop confirm" ref={ref} style={at} role="dialog" aria-labelledby={titleId}>
      <b className="rw-t" id={titleId}>
        {t('thread.rewind.title')}
      </b>
      {modelNote && (
        <p className="rw-fact">
          <Facts text={modelNote} />
        </p>
      )}
      {reason && <p className="rw-fact">{reason}</p>}
      <div className="rw-actions">
        <Button variant="primary" autoFocus data-tip={t('thread.rewind.filesStay')} onClick={() => onRewind()}>
          {t('thread.rewind.rewind')}
        </Button>
        <Button keys={{ key: 'Escape' }} onClick={onClose}>
          {t('common.cancel')}
        </Button>
        {choice && 'counts' in choice && (
          <RestoreButton counts={choice.counts} onRestore={() => onRewind(choice.counts)} />
        )}
      </div>
    </div>,
    document.body
  )
}

function RestoreButton({ counts, onRestore }: { counts: Counts; onRestore: () => void }) {
  const t = useT()
  return (
    <Button variant="danger" className="rw-restore" data-tip={t('thread.rewind.restoreTip')} onClick={onRestore}>
      {richT(t, 'thread.rewind.restore', { files: <b>{filesLabel(counts.reverted + counts.removed)}</b> })}
      {counts.removed > 0 && (
        <>
          <FactDot />
          <b>{t('thread.rewind.removed', { count: String(counts.removed) })}</b>
        </>
      )}
    </Button>
  )
}
