// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Session } from '@shared/protocol'
import { useStore } from '../../store'
import { childrenOf } from '../../store/nesting'
import { userTurns } from '../../store/aside-model'
import { DetachConfirm } from './DetachConfirm'
import type { MenuPos } from './RailMenu'
import { trace } from '../lib/trace'
import { useT } from '../../i18n'
import { ConfirmSheet, factsLine, type Fact, type SheetAction } from './ConfirmSheet'

const log = trace('sidebar')

export { ConfirmSheet, factsLine, type Fact, type SheetAction }

export type RowSheetKind =
  | { kind: 'delete' }
  | { kind: 'archive' }
  | { kind: 'detach'; at: MenuPos; parentTitle?: string | undefined }


const useKids = (session: Session): number => useStore((s) => childrenOf(s.sessions, session.id).length)

function useTurns(sessionId: Session['id']): number {
  const thread = useStore((s) => s.threads[sessionId])
  const gap = useStore((s) => s.historyGap[sessionId])
  return thread && !gap ? userTurns(thread) : 0
}

export function DeleteSessionSheet({ session, onClose }: { session: Session; onClose: () => void }) {
  const deleteSession = useStore((s) => s.deleteSession)
  const turns = useTurns(session.id)
  const kids = useKids(session)
  const t = useT()
  const facts: Fact[] = []
  if (turns > 0) facts.push([turns, t('chrome.facts.turns', { count: turns })])
  if (kids > 0) facts.push([kids, t('chrome.facts.kidsStay', { count: kids })])
  return (
    <ConfirmSheet
      label={t('chrome.palette.deleteSession')}
      className="del-session"
      head={t('chrome.sheet.deleteHead', { title: session.title })}
      body={factsLine([...facts, t('chrome.facts.cantUndo')])}
      danger={{
        label: t('common.delete'),
        run: () => {
          log('rail-menu', { action: 'delete', sessionId: session.id })
          void deleteSession(session.id)
        }
      }}
      onClose={onClose}
    />
  )
}

function ArchiveFamilySheet({ session, onClose }: { session: Session; onClose: () => void }) {
  const archiveSession = useStore((s) => s.archiveSession)
  const kids = useKids(session)
  const t = useT()
  return (
    <ConfirmSheet
      label={t('chrome.sheet.archiveLabel')}
      head={t('chrome.sheet.archiveHead', { title: session.title, count: kids })}
      body={t('chrome.sheet.archiveBody')}
      safe={{
        label: t('chrome.sheet.archive'),
        run: () => {
          log('rail-menu', { action: 'archive', sessionId: session.id, kids })
          void archiveSession(session.id)
        }
      }}
      onClose={onClose}
    />
  )
}

export function RowSheet({ sheet, session, onClose }: { sheet: RowSheetKind; session: Session; onClose: () => void }) {
  switch (sheet.kind) {
    case 'delete':
      return <DeleteSessionSheet session={session} onClose={onClose} />
    case 'archive':
      return <ArchiveFamilySheet session={session} onClose={onClose} />
    case 'detach':
      return (
        <DetachConfirm
          child={session}
          parentTitle={sheet.parentTitle}
          at={sheet.at}
          onClose={onClose}
        />
      )
  }
}
