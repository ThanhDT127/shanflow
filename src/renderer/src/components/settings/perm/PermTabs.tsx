// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import type { AgentEngine } from '@shared/protocol'
import { ExtFrame } from '../ext/ExtFrame'
import type { EngineCount } from '../ext/EngineTabs'

export function PermTabs({ claude, children }: { claude: EngineCount; children: (engine: AgentEngine) => ReactNode }) {
  return (
    <div className="prm-eng">
      <ExtFrame
        tabs={[
          { engine: 'claude', count: claude },
          { engine: 'codex', count: null },
          { engine: 'antigravity', count: null }
        ]}
      >
        {children}
      </ExtFrame>
    </div>
  )
}
