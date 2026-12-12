// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import type { NestRecord, SessionId } from '@shared/protocol'
import { formatClock } from '@shared/schedule-time'
import { absoluteTime, useStore, type ThreadItem } from '../../../store'
import { NestUp } from '../../icons'
import { FactDot } from '../../lib/FactDot'
import { ScheduleNoteRow } from './ScheduleNoteRow'
import { getT, useT } from '../../../i18n'
import { richT } from '../../../i18n/rich'

type NestRecordItem = Extract<ThreadItem, { role: 'nestRecord' }>

export function NestRecordRow({ item }: { item: NestRecordItem }) {
  const { record } = item
  if (record.kind === 'schedule') return <ScheduleNoteRow note={record.note} at={record.at} />
  return (
    <div className="perm-note nest-rec">
      <NestUp />
      <span className="nr-t">{recordLine(record)}</span>
    </div>
  )
}

function recordLine(record: Exclude<NestRecord, { kind: 'schedule' }>): ReactNode {
  const t = getT()
  if (record.kind === 'report-waits')
    return <span className="wait">{t('thread.nest.reportWaits', { count: record.count })}</span>
  const peer = { peer: <PeerName id={record.peerId} title={record.peerTitle} /> }
  const time = (
    <span data-tip={absoluteTime(record.at)}>
      <FactDot />
      {formatClock(record.at)}
    </span>
  )
  switch (record.kind) {
    case 'reported':
      return <>{richT(t, 'thread.nest.reported', peer)}{time}</>
    case 'detached-child':
      return (
        <>
          {t('thread.nest.detached')}
          <FactDot />
          {peer.peer}
          <FactDot />
          {t('thread.nest.noLongerReports')}{time}
        </>
      )
    case 'detached-from':
      return <>{richT(t, 'thread.nest.detachedFrom', peer)}{time}</>
  }
}

function PeerName({ id, title }: { id: SessionId; title: string }) {
  const t = useT()
  const live = useStore((s) => s.sessions.find((x) => x.id === id)?.title)
  const openSession = useStore((s) => s.openSession)
  if (live === undefined) return <b>{title}</b>
  return (
    <button type="button" className="nm" data-tip={t('thread.nest.open', { name: live })} onClick={() => void openSession(id)}>
      <b>{live}</b>
    </button>
  )
}
