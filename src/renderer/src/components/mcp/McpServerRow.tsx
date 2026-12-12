// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState, type ReactNode } from 'react'
import type { AgentEngine, McpConfigScope, McpRoster, McpServerView } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { PluginSource } from '../plugins/PluginSource'
import { Edit, Trash } from '../icons'
import { Facts } from '../lib/FactDot'
import { CONNECTORS, READ_ONLY, SIGN_IN } from './mcp-list-copy'
import { McpRowNotes } from './McpRowNotes'
import { McpRemoveSheet } from './McpRemoveSheet'
import { isOn, isRemote, pluginOf, readOnlyRow, rowFace, runsText, rowPlugin, signsInHere, undecidedRow } from './McpServerState'
import type { McpRosterState, RowLocal } from './useMcpRoster'
import { Button, Switch } from '../controls'

interface RowProps {
  row: McpServerView
  l: RowLocal
  read: McpRoster
  roster: McpRosterState
  onEdit: (row: McpServerView) => void
}

type ActionProps = RowProps & { remove: ReactNode }

function FromPlugin({ row, engine }: { row: McpServerView; engine: AgentEngine }) {
  const openPlugins = useStore((s) => s.openPlugins)
  const plugin = rowPlugin(row)
  const t = useT()
  return (
    <div className="mcp-src">
      <span>{plugin ? <PluginSource engine={engine} focus={plugin} onOpen={openPlugins} /> : t('settings.mcp.row.fromPlugin')}</span>
    </div>
  )
}

function Src({ row, read }: Pick<RowProps, 'row' | 'read'>) {
  const t = useT()
  if (row.source === 'plugin') return <FromPlugin row={row} engine={read.engine} />

  const kind = read.capabilities.connectorKind
  const owner = row.source === 'connector' && kind ? CONNECTORS[kind].owner : READ_ONLY[row.source]
  if (owner) return <div className="mcp-src">{owner}</div>
  const runs = runsText(row)
  if (!runs) return null
  const lead = undecidedRow(row) ? t(isRemote(row) ? 'settings.mcp.row.connectsTo' : 'settings.mcp.row.runs') : null
  return (
    <div className="mcp-src">
      <span>
        {lead && <span className="k">{lead}</span>}
        <code data-tip={runs}>{runs}</code>
      </span>
      {isRemote(row) && (
        <span className="mcp-egress-dot" data-tip={t('settings.mcp.row.remote')}>
          {t('settings.mcp.egress')}
        </span>
      )}
    </div>
  )
}

function IconBtn({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      className={`mcp-icon-btn${danger ? ' danger' : ''}`}
      data-tip={label}
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

function DecideActions({ row, roster, remove }: Pick<ActionProps, 'row' | 'roster' | 'remove'>) {
  const t = useT()
  return (
    <>
      <Button
        small
        aria-label={t('settings.mcp.row.approveAria', { name: row.name })}
        onClick={() => roster.decide(row, true)}
      >
        {t('settings.mcp.row.approve')}
      </Button>
      {row.state === 'pending-approval' && (
        <Button
          small
          aria-label={t('settings.mcp.row.rejectAria', { name: row.name })}
          onClick={() => roster.decide(row, false)}
        >
          {t('settings.mcp.row.reject')}
        </Button>
      )}
      {remove}
    </>
  )
}

function OwnActions({ row, l, read, roster, onEdit, remove }: ActionProps) {
  const on = isOn(row, l)
  const signIn = on && (l.state ?? row.state) === 'needs-auth' && signsInHere(row, read.capabilities.connectorKind) && !l.terminal
  const test = on && !signIn && read.capabilities.testConnection && row.transport !== 'connector'
  const here = read.capabilities.disableTiers.includes('project')
  const t = useT()
  return (
    <>
      {signIn && (
        <Button small data-tip={t('settings.opensBrowser')} onClick={() => roster.signIn(row)}>
          {SIGN_IN[read.engine]}
        </Button>
      )}
      {test && (
        <Button
          small
          aria-label={t('settings.mcp.row.testAria', { name: row.name })}
          disabled={l.testing}
          onClick={() => roster.test(row)}
        >
          {t('settings.mcp.row.test')}
        </Button>
      )}
      {row.toggleable && (
        <Switch
          on={on}
          ariaLabel={t('settings.mcp.row.switchAria', {
            name: row.name,
            on: on ? 'on' : 'off',
            here: here ? 'yes' : 'no'
          })}
          onChange={(next) => roster.toggle(row, next)}
        />
      )}
      {row.editable && (
        <IconBtn label={t('settings.mcp.row.editAria', { name: row.name })} onClick={() => onEdit(row)}>
          <Edit />
        </IconBtn>
      )}
      {remove}
    </>
  )
}

function Actions(props: RowProps & { onRemove: () => void }) {
  const { row, l, read, roster, onRemove } = props
  const t = useT()
  if (l.removed) return null
  if (l.signing)
    return (
      <Button small onClick={() => roster.cancelSignIn(row)}>
        {t('common.cancel')}
      </Button>
    )
  if (readOnlyRow(row, read.capabilities.connectorKind)) return null
  const remove = row.editable && (
    <IconBtn label={t('settings.mcp.remove.label', { name: row.name })} danger onClick={onRemove}>
      <Trash />
    </IconBtn>
  )
  return undecidedRow(row) ? <DecideActions row={row} roster={roster} remove={remove} /> : <OwnActions {...props} remove={remove} />
}

export function McpServerRow({ row, l, read, roster, onEdit, focused }: RowProps & { focused: boolean }) {
  const [confirming, setConfirming] = useState(false)
  const face = rowFace(row, l, read.freshness)
  const dim = face.mark === 'off' || face.mark === 'rej' || !!l.removed
  return (
    <li className={`mcp-row${dim ? ' dim' : ''}${focused ? ' focused' : ''}`} data-name={row.name}>
      <span className={`mcp-mk ${face.mark}`} data-tip={face.text} />
      <div className="mcp-l1">
        <span className="mcp-nm">{pluginOf(row).name}</span>
        {row.transport !== 'connector' && <span className="mcp-tp">{row.transport}</span>}
        <span className={`mcp-st${face.bad ? ' bad' : ''}`}>
          <Facts text={face.text} />
        </span>
      </div>
      <div className="mcp-acts">
        <Actions row={row} l={l} read={read} roster={roster} onEdit={onEdit} onRemove={() => setConfirming(true)} />
      </div>
      <Src row={row} read={read} />
      <McpRowNotes row={row} l={l} read={read} roster={roster} />
      {confirming && !l.removed && (
        <McpRemoveSheet
          name={row.name}
          scope={row.source as McpConfigScope}
          onRemove={() => roster.remove(row)}
          onClose={() => setConfirming(false)}
        />
      )}
    </li>
  )
}
