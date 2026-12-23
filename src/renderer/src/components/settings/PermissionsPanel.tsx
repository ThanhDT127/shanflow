// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { PermTabs } from './perm/PermTabs'
import { AppModeBox } from './perm/ModeBox'
import { AppClaude } from './perm/ClaudeTab'
import { AgyNote, AppCodex } from './perm/CodexTab'
import { useClaudeRules } from './perm/useClaudeRules'

export function PermissionsPanel() {
  const rules = useClaudeRules(null)
  return (
    <>
      <AppModeBox />
      <PermTabs claude={rules.rules?.length}>
        {(engine) => (engine === 'claude' ? <AppClaude state={rules} /> : engine === 'codex' ? <AppCodex /> : <AgyNote />)}
      </PermTabs>
    </>
  )
}
