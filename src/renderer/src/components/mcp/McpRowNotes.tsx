// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { McpRoster, McpServerView } from '@shared/protocol'
import { mcpCliCommand } from '@shared/mcp'
import { useT } from '../../i18n'
import { richT } from '../../i18n/rich'
import { APPROVED_BY_ALL, NEXT_TURN, OFF_TIMING, PROJECT_FILE_BLOCKED, SIGNING_IN_WHY, approvalWhy, unknownWhy } from './mcp-list-copy'
import { isRemote, signsInHere } from './McpServerState'
import type { McpRosterState, RowLocal } from './useMcpRoster'
import { Button } from '../controls'

interface NoteProps {
  row: McpServerView
  l: RowLocal
  read: McpRoster
  roster: McpRosterState
}

const note = (text: string, quiet = false) => <div className={`mcp-x${quiet ? ' quiet' : ''}`}>{text}</div>

function Cmd({ command }: { command: string }) {
  const t = useT()
  return (
    <span className="mcp-cmd">
      <code>{command}</code>
      <Button small onClick={() => void navigator.clipboard.writeText(command)}>
        {t('common.copy')}
      </Button>
    </span>
  )
}

function DecisionNotes({ row, state }: { row: McpServerView; state: McpServerView['state'] }) {
  const byAll = row.approvedBy && APPROVED_BY_ALL[row.approvedBy]
  const t = useT()
  return (
    <>
      {state === 'pending-approval' && note(approvalWhy(isRemote(row)))}
      {state === 'rejected' && note(t('settings.mcp.rejectedWhy'))}
      {row.declaredIn && (
        <div className="mcp-x quiet">
          <span>{richT(t, 'settings.mcp.declaredIn', { file: <code>{row.declaredIn}</code> })}</span>
        </div>
      )}
      {row.approvedBy === 'until-quit' && note(t('settings.mcp.untilQuitWhy'))}
      {byAll && note(byAll, true)}
    </>
  )
}

function StateNotes({ row, l, read }: Omit<NoteProps, 'roster'>) {
  const state = l.state ?? row.state
  const error = l.error !== undefined ? l.error : row.error
  const unread = read.freshness === 'config-only' && !l.state
  const blocked = row.toggleBlocked === 'project-file' && PROJECT_FILE_BLOCKED[read.engine]
  const t = useT()
  return (
    <>
      {!unread && state === 'failed' && error && note(error)}
      {!unread && state === 'unknown' && note(unknownWhy(read.engine), true)}
      {read.freshness === 'live' && read.capabilities.toggleApplies === 'live' && state === 'not-running' && !l.decided && note(t('settings.mcp.addedAfter'))}
      {blocked && note(blocked, true)}
    </>
  )
}

function TimingNotes({ row, l, read }: Omit<NoteProps, 'roster'>) {
  const state = l.state ?? row.state
  const applies = read.capabilities.toggleApplies
  const t = useT()
  if (l.removed) return note(t('settings.mcp.removed'))
  if (l.decided && state !== 'pending-approval' && state !== 'disabled') return note(NEXT_TURN[applies])
  const off = l.state === 'disabled' && OFF_TIMING[applies]
  return off ? note(off) : null
}

function SignInNotes({ row, l, read, roster }: NoteProps) {
  const state = l.state ?? row.state
  const inTerminal = state === 'needs-auth' && row.signIn !== 'none' && !signsInHere(row, read.capabilities.connectorKind)
  const terminal = l.terminal || (inTerminal ? mcpCliCommand('login', row.name) : '')
  const t = useT()
  return (
    <>
      {l.signing && note(SIGNING_IN_WHY[read.engine])}
      {!l.signing && l.error && state === 'needs-auth' && note(t('settings.mcp.signInFailed', { error: l.error }))}
      {terminal && (
        <div className="mcp-x">
          <span className="why">{t('settings.mcp.useTerminal')}</span>
          <Cmd command={terminal} />
        </div>
      )}
      {l.signedIn && state === 'connected' && read.capabilities.signOut && (
        <div className="mcp-x quiet">
          <span>{t('settings.mcp.signedIn')}</span>
          <button type="button" className="mcp-lnk" onClick={() => roster.signOut(row)}>
            {t('settings.signOut.button')}
          </button>
        </div>
      )}
    </>
  )
}

export function McpRowNotes({ row, l, read, roster }: NoteProps) {
  const t = useT()
  return (
    <>
      <DecisionNotes row={row} state={l.state ?? row.state} />
      <StateNotes row={row} l={l} read={read} />
      <TimingNotes row={row} l={l} read={read} />
      <SignInNotes row={row} l={l} read={read} roster={roster} />
      {l.failed && (
        <div className="mcp-x" role="alert">
          <span className="mcp-bad">{t('settings.mcp.saveFailed')}</span>
        </div>
      )}
    </>
  )
}
