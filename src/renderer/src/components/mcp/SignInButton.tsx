// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { McpCapabilities, McpServerView } from '@shared/protocol'
import { useT } from '../../i18n'
import { Button } from '../controls'
import { signsInHere } from './McpServerState'

const CLAUDE_CONNECTORS_URL = 'https://claude.ai/settings/connectors'

const onClaudeAi = (row: McpServerView, kind: McpCapabilities['connectorKind']): boolean => row.signIn === 'connector' && kind === 'claude.ai'

export const hasSignIn = (row: McpServerView, kind: McpCapabilities['connectorKind']): boolean => onClaudeAi(row, kind) || signsInHere(row, kind)

export function SignInButton({
  row,
  label,
  kind,
  retry,
  viaTerminal,
  onSignIn
}: {
  row: McpServerView
  label: string
  kind: McpCapabilities['connectorKind']
  retry: boolean
  viaTerminal: boolean
  onSignIn: () => void
}) {
  const t = useT()
  if (onClaudeAi(row, kind))
    return (
      <Button small data-tip={t('settings.mcp.signin.onClaudeTip', { name: label.replace(/^claude\.ai /, '') })} onClick={() => void window.open(CLAUDE_CONNECTORS_URL, '_blank', 'noopener')}>
        {t('settings.mcp.signin.onClaude')}
      </Button>
    )
  if (!signsInHere(row, kind)) return null
  if (row.signIn === 'connector')
    return (
      <Button small data-tip={t('settings.opensBrowser')} onClick={onSignIn}>
        {t('settings.connectOut')}
      </Button>
    )
  return (
    <Button small data-tip={t(viaTerminal ? 'settings.mcp.signin.tipTerminal' : 'settings.mcp.signin.tip')} onClick={onSignIn}>
      {t(retry ? 'settings.mcp.signin.tryAgain' : 'settings.mcp.signin.button')}
    </Button>
  )
}
