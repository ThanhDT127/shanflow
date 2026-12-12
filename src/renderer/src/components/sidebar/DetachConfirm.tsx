// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { Session } from '@shared/protocol'
import { useStore } from '../../store'
import { useDismiss } from '../lib/overlay/useDismiss'
import { useConfirmKeys } from '../lib/overlay/useConfirmKeys'
import { usePinnedAt, type MenuPos } from './RailMenu'
import { trace } from '../lib/trace'
import { FactDot } from '../lib/FactDot'
import { useT } from '../../i18n'
import { Button } from '../controls'

const log = trace('sidebar')

export function DetachConfirm({
  child,
  parentTitle,
  at,
  onClose
}: {
  child: Pick<Session, 'id' | 'title'>
  parentTitle?: string | undefined
  at: MenuPos
  onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const id = useId()
  const style = usePinnedAt(ref, at)
  const detachSession = useStore((s) => s.detachSession)
  const t = useT()
  useDismiss(true, ref, onClose)
  useConfirmKeys(ref, false)

  return createPortal(
    <div
      className="detach-pop confirm"
      ref={ref}
      style={style}
      role="dialog"
      aria-labelledby={`${id}-t`}
      aria-describedby={`${id}-b`}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      <b id={`${id}-t`}>{t('chrome.detach.head', { title: child.title })}</b>
      <p id={`${id}-b`}>
        {parentTitle ? t('chrome.detach.stopsReportingTo', { parent: parentTitle }) : t('chrome.detach.stopsReporting')}
        <FactDot />
        <span className="nw">{t('chrome.detach.cantUndo')}</span>
      </p>
      <div className="acts">
        <Button
          variant="primary"
          autoFocus
          onClick={() => {
            log('detach', { sessionId: child.id })
            onClose()
            void detachSession(child.id)
          }}
        >
          {t('chrome.detach.button')}
        </Button>
        <Button keys={{ key: 'Escape' }} onClick={onClose}>
          {t('common.cancel')}
        </Button>
      </div>
    </div>,
    document.body
  )
}
