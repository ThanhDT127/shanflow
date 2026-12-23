// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEngine, McpServerView } from '@shared/protocol'
import { useT } from '../../i18n'
import { Button } from '../controls'

export const signsInThroughAgy = (engine: AgentEngine, row: McpServerView): boolean => engine === 'antigravity' && row.transport === 'http'

export function AgySignInButton({ onSignIn }: { onSignIn: () => void }) {
  const t = useT()
  return (
    <Button variant="ghost" small className="mcp-agy-signin" data-tip={t('settings.mcp.signin.agyTip')} onClick={onSignIn}>
      {t('settings.mcp.signin.agy')}
    </Button>
  )
}
