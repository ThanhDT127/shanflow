// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState, type ReactNode } from 'react'
import type { McpConfigScope, McpRoster, McpServerView } from '@shared/protocol'
import { useT, type T } from '../../i18n'
import { richT } from '../../i18n/rich'
import { Button, Switch } from '../controls'
import { Lock } from '../icons'
import { ExtItem, ExtRemote, type ExtMenuEntry, type ExtStatus } from '../settings/ext/ExtItem'
import { MARK, PROJECT_FILE_BLOCKED, READ_ONLY, SIGNING_IN_WHY, SIGN_IN, STATE_TEXT, type McpMark } from './mcp-list-copy'
import { isOn, isRemote, pluginOf, rowPlugin, runsText, signsInHere, undecidedRow } from './McpServerState'
import { McpRemoveSheet } from './McpRemoveSheet'
import type { McpRosterState, RowLocal } from './useMcpRoster'

const STATUS: Record<McpMark, ExtStatus> = { ok: 'ok', bad: 'bad', auth: 'wait', wait: 'wait', start: 'wait', off: 'off', unk: 'off', rej: 'off' }

export interface McpItemMode {
  health: boolean
  switches: boolean
  own: boolean
  pluginLine: boolean
  authLine?: string
}

function Runs({ row }: { row: McpServerView }) {
  const runs = runsText(row)
  if (!runs) return null
  return isRemote(row) ? <ExtRemote address={runs} /> : <code>{runs}</code>
}

type Detail = { detail?: ReactNode; tone?: 'err' | 'ask' }

interface Ctx {
  t: T
  row: McpServerView
  l: RowLocal
  read: McpRoster
  roster: McpRosterState
  mode: McpItemMode
}

function localDetail({ t, l, read }: Ctx): Detail | null {
  if (l.failed) return { detail: t('settings.mcp.saveFailed'), tone: 'err' }
  if (l.removed) return { detail: t('settings.mcp.removed') }
  if (l.signing) return { detail: SIGNING_IN_WHY[read.engine], tone: 'ask' }
  if (l.terminal) return { detail: <code data-tip={t('settings.ext.mcp.inTerminal')}>{l.terminal}</code>, tone: 'ask' }
  return null
}

function stateDetail({ t, row, l, mode }: Ctx): Detail {
  const state = l.state ?? row.state
  const error = l.error !== undefined ? l.error : row.error
  if (state === 'needs-auth') return { detail: error ? t('settings.mcp.signInFailed', { error }) : (mode.authLine ?? t('settings.mcp.state.needsAuth')), tone: 'ask' }
  if (state === 'failed' && error) return { detail: error, tone: 'err' }
  if (state === 'pending-approval')
    return { detail: richT(t, isRemote(row) ? 'settings.ext.mcp.wantsUrl' : 'settings.ext.mcp.wants', { what: <Runs row={row} /> }), tone: 'ask' }
  if (state === 'rejected') return { detail: t('settings.mcp.rejectedWhy') }
  const plugin = rowPlugin(row)
  if (mode.pluginLine && plugin) return { detail: t('settings.ext.mcp.whilePlugin', { plugin: plugin.split('@')[0]! }) }
  return { detail: <Runs row={row} /> }
}

function stateOf({ t, row, l }: Ctx): { text?: string; bad?: boolean } {
  if (l.testing) return { text: t('settings.mcp.row.testing') }
  const state = l.state ?? row.state
  const tools = l.tools ?? row.tools.length
  if (state === 'connected') return { text: tools ? t('settings.ext.mcp.tools', { count: tools }) : STATE_TEXT.connected }
  if (state === 'failed') return { text: STATE_TEXT.failed, bad: true }
  return state === 'disabled' ? { text: STATE_TEXT.disabled } : {}
}

function menuOf({ t, row, l, read, roster }: Ctx, edit: () => void, remove: () => void): ExtMenuEntry[] | undefined {
  const runs = runsText(row)
  const entries: ExtMenuEntry[] = []
  if (isOn(row, l) && read.capabilities.testConnection) entries.push({ label: t('settings.mcp.row.test'), run: () => roster.test(row) })
  if (row.editable) entries.push({ label: t('settings.ext.menu.edit'), run: edit })
  if (runs && isRemote(row)) entries.push({ label: t('settings.ext.menu.copyAddress'), run: () => void navigator.clipboard.writeText(runs) })
  if (l.signedIn && read.capabilities.signOut) entries.push({ label: t('settings.signOut.button'), run: () => roster.signOut(row) })
  if (row.editable) entries.push('-', { label: t('settings.ext.menu.remove'), run: remove, danger: true })
  return entries.length ? entries : undefined
}

function Decide({ t, row, roster }: Ctx) {
  return (
    <>
      <Button small aria-label={t('settings.mcp.row.approveAria', { name: row.name })} onClick={() => roster.decide(row, true)}>
        {t('settings.mcp.row.approve')}
      </Button>
      {row.state === 'pending-approval' && (
        <Button small aria-label={t('settings.mcp.row.rejectAria', { name: row.name })} onClick={() => roster.decide(row, false)}>
          {t('settings.mcp.row.reject')}
        </Button>
      )}
    </>
  )
}

const lockWhy = ({ row, read }: Ctx): string | undefined =>
  row.toggleBlocked === 'project-file' ? PROJECT_FILE_BLOCKED[read.engine] : row.toggleBlocked && READ_ONLY.managed

function Switching(c: Ctx) {
  const { t, row, l, read, roster, mode } = c
  const on = isOn(row, l)
  const signIn = on && (l.state ?? row.state) === 'needs-auth' && signsInHere(row, read.capabilities.connectorKind) && !l.terminal
  const locked = mode.switches ? lockWhy(c) : undefined
  return (
    <>
      {signIn && (
        <Button small data-tip={t('settings.opensBrowser')} onClick={() => roster.signIn(row)}>
          {SIGN_IN[read.engine]}
        </Button>
      )}
      {mode.switches && row.toggleable && (
        <Switch on={on} ariaLabel={t('settings.mcp.row.switchAria', { name: row.name, on: on ? 'on' : 'off', here: read.engine === 'claude' ? 'yes' : 'no' })} onChange={(next) => roster.toggle(row, next)} />
      )}
      {locked && (
        <span className="sx-lock" role="img" aria-label={locked} data-tip={locked}>
          <Lock />
        </span>
      )}
    </>
  )
}

function Controls(c: Ctx) {
  if (c.l.removed) return null
  if (c.l.signing)
    return (
      <Button small onClick={() => c.roster.cancelSignIn(c.row)}>
        {c.t('common.cancel')}
      </Button>
    )
  return c.mode.own && undecidedRow(c.row) ? <Decide {...c} /> : <Switching {...c} />
}

export function McpItem({
  row,
  read,
  roster,
  mode,
  onEdit
}: {
  row: McpServerView
  read: McpRoster
  roster: McpRosterState
  mode: McpItemMode
  onEdit: (row: McpServerView) => void
}) {
  const t = useT()
  const [confirming, setConfirming] = useState(false)
  const l = roster.rowLocal(row)
  const c: Ctx = { t, row, l, read, roster, mode }
  const { detail, tone } = localDetail(c) ?? stateDetail(c)
  const state = mode.health ? stateOf(c) : !mode.switches && row.state === 'disabled' ? { text: STATE_TEXT.disabled } : {}
  const mark = l.signing || l.testing ? 'start' : MARK[l.state ?? row.state]
  return (
    <>
      <ExtItem
        name={pluginOf(row).name}
        status={mode.health ? STATUS[mark] : undefined}
        detail={detail}
        detailTone={tone}
        state={state.text}
        stateBad={state.bad}
        tip={runsText(row)}
        find={`${row.name} ${runsText(row) ?? ''}`}
        menu={mode.own ? menuOf(c, () => onEdit(row), () => setConfirming(true)) : undefined}
      >
        {(mode.own || mode.switches) && <Controls {...c} />}
      </ExtItem>
      {confirming && !l.removed && (
        <McpRemoveSheet name={row.name} scope={row.source as McpConfigScope} engine={read.engine} onRemove={() => roster.remove(row)} onClose={() => setConfirming(false)} />
      )}
    </>
  )
}
