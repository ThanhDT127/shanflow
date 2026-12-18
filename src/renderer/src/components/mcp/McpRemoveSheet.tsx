// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEngine, McpConfigScope } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { richT } from '../../i18n/rich'
import { ConfirmSheet } from '../sidebar/FamilySheets'
import { FactDot } from '../lib/FactDot'
import { selectMcpProject } from './mcp-project'

function Reach({ scope }: { scope: McpConfigScope }) {
  const name = useStore((s) => selectMcpProject(s)?.name)
  const t = useT()
  const claude = <code>claude</code>
  if (scope === 'user')
    return (
      <>
        {t('settings.mcp.remove.user')}
        <FactDot />
        {richT(t, 'settings.mcp.remove.terminal', { claude })}
      </>
    )
  if (scope === 'local')
    return (
      <>
        {richT(t, 'settings.mcp.remove.from', { name: <b>{name}</b> })}
        <FactDot />
        {richT(t, 'settings.mcp.remove.terminalThere', { claude })}
      </>
    )
  return (
    <>
      {richT(t, 'settings.mcp.remove.fromFile', { name: <b>{name}</b>, file: <code>.mcp.json</code> })}
      <FactDot />
      {t('settings.mcp.remove.everyone')}
    </>
  )
}

const REMOVE_FROM = { codex: 'settings.mcp.remove.codex', antigravity: 'settings.mcp.remove.agy' } as const

export function McpRemoveSheet({
  name,
  scope,
  engine = 'claude',
  onRemove,
  onClose
}: {
  name: string
  scope: McpConfigScope
  engine?: AgentEngine | undefined
  onRemove: () => void
  onClose: () => void
}) {
  const t = useT()
  return (
    <ConfirmSheet
      label={t('settings.mcp.remove.label', { name })}
      className="mcp-rm-sheet"
      head={t('settings.mcp.remove.head', { name })}
      body={engine === 'claude' ? <Reach scope={scope} /> : richT(t, REMOVE_FROM[engine], { name: <b>{name}</b> })}
      danger={{ label: t('common.remove'), title: t('settings.plugins.uninstall.tip'), run: onRemove }}
      onClose={onClose}
    />
  )
}
