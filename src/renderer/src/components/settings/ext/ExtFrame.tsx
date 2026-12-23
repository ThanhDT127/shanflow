// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { AgentEngine, Project } from '@shared/protocol'
import { useStore } from '../../../store'
import { EXTERNAL_ENGINES } from '@shared/engines'
import { offeredExternal } from '../../composer/engine-models'
import { TEST_IDS } from '../../../testids'
import { EngineTabs, type EngineCount, type EngineTab } from './EngineTabs'
import { ExtEmpty } from './ExtParts'

export interface ExtPaneProps {
  scope: 'app' | 'project'
  project: Project | undefined
  active: boolean
}

const SETTLING: ReadonlySet<string | undefined> = new Set(['ready', 'unknown'])

export function useOfferedEngines(): AgentEngine[] {
  return useStore(
    useShallow((s): AgentEngine[] => {
      const offered = offeredExternal(s)
      const shown = EXTERNAL_ENGINES.filter((e) => offered.includes(e) || (!!s.engineAuth[e] && SETTLING.has(s.engineAuth[e]?.state)))
      return ['claude', ...shown.filter((e) => e !== 'antigravity' || !!s.engineAuth.antigravity)]
    })
  )
}

export function useExtEngine(): AgentEngine {
  const offered = useOfferedEngines()
  const want = useStore((s) => s.settingsEngine)
  return want && offered.includes(want) ? want : 'claude'
}

export const tabCount = (n: number | null | undefined, engine: AgentEngine, current: AgentEngine): EngineCount =>
  n !== undefined ? n : engine === current ? undefined : null

export function ExtFrame({ tabs, children }: { tabs: readonly EngineTab[]; children: (engine: AgentEngine) => ReactNode }) {
  const offered = useOfferedEngines()
  const shown = tabs.filter((x) => offered.includes(x.engine))
  const want = useStore((s) => s.settingsEngine)
  const pick = useStore((s) => s.setSettingsEngine)
  const tab = shown.find((x) => x.engine === want) ?? shown[0]!
  return (
    <div className="sx-pane" data-testid={TEST_IDS.extPane} data-engine={tab.engine}>
      <EngineTabs tabs={shown} current={tab.engine} onPick={pick} />
      {tab.count === 'none' ? <ExtEmpty title={tab.why ?? ''}>{tab.whyMore}</ExtEmpty> : children(tab.engine)}
    </div>
  )
}
