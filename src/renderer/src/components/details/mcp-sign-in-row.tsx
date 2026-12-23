// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { McpCapabilities, McpServerView } from '@shared/protocol'
import { getT } from '../../i18n'
import { STATE_TEXT } from '../mcp/mcp-list-copy'
import { SignInButton, hasSignIn } from '../mcp/SignInButton'
import type { RowSignIns } from '../mcp/useRowSignIns'
import type { McpRow } from './DetailsLists'

export function withSignIn(row: McpRow, s: McpServerView, signIns: RowSignIns, kind: McpCapabilities['connectorKind']): McpRow {
  const show = signIns.show(s)
  if (!show) return row
  const t = getT()
  if (show.kind === 'done') return { ...row, health: 'ok', tip: STATE_TEXT.connected }
  if (show.kind === 'waiting') return { ...row, end: <span className="w">{t('settings.mcp.signin.waiting')}</span>, tip: t('settings.mcp.signin.waitingTip') }
  if (show.kind === 'new-sessions')
    return { ...row, end: <span className="w">{t('settings.mcp.signin.signedIn')}</span>, line2: <span className="q">{t('settings.mcp.signin.usedFromNew')}</span>, tip: t('settings.mcp.signin.newSessions') }
  const needs = { ...row, health: 'auth' as const, tip: show.tip ?? row.tip }
  if (!hasSignIn(s, kind)) return needs
  const button = (
    <SignInButton row={s} label={row.label} kind={kind} retry={show.retry} viaTerminal={signIns.viaTerminal(s.name)} onSignIn={() => signIns.start(s)} />
  )
  return { ...needs, line2: button }
}
