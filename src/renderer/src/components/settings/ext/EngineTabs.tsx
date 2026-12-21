// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import type { AgentEngine } from '@shared/protocol'
import { ENGINE_NAME } from '@shared/codex'
import { useT } from '../../../i18n'
import { ENGINE_MARK } from '../../icons/engine'
import { TEST_IDS } from '../../../testids'

export type EngineCount = number | undefined | null | 'none'

export interface EngineTab {
  engine: AgentEngine
  count: EngineCount
  why?: string
  whyMore?: ReactNode
  dot?: string
}

export function EngineTabs({
  tabs,
  current,
  onPick
}: {
  tabs: readonly EngineTab[]
  current: AgentEngine
  onPick: (engine: AgentEngine) => void
}) {
  const t = useT()
  return (
    <div className="sx-tabs" role="tablist" aria-label={t('settings.ext.engines')}>
      {tabs.map(({ engine, count, why, dot }) => {
        const Mark = ENGINE_MARK[engine]
        const none = count === 'none'
        return (
          <button
            key={engine}
            type="button"
            role="tab"
            aria-selected={engine === current}
            className={`sx-tab${engine === current ? ' on' : ''}${none ? ' dim' : ''}`}
            data-testid={TEST_IDS.extEngineTab}
            data-engine={engine}
            data-tip={none ? why : undefined}
            onClick={() => onPick(engine)}
          >
            <Mark aria-hidden />
            {ENGINE_NAME[engine]}
            {!none && count !== null && <span className="sx-tab-n">{count ?? '…'}</span>}
            {dot && <i className="set-dot" role="img" aria-label={dot} />}
          </button>
        )
      })}
    </div>
  )
}
