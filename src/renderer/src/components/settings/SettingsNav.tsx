// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment } from 'react'
import type { AgentEngine } from '@shared/protocol'
import { ENGINE_NAME } from '@shared/codex'
import { useT } from '../../i18n'
import type { SettingsTab } from '../../store/types'
import { ENGINE_MARK } from '../icons/engine'
import { EXT_TABS, TAB_TITLE } from './options'
import { useEngineStatus } from './EngineStatus'
import { TEST_IDS } from '../../testids'

const ENGINE_TAB: Partial<Record<SettingsTab, AgentEngine>> = { claude: 'claude', codex: 'codex', antigravity: 'antigravity' }

function NavWarn({ engine }: { engine: AgentEngine }) {
  const t = useT()
  const { warn, why } = useEngineStatus(engine)
  const what = why ?? t('settings.nav.signedOut', { engine: ENGINE_NAME[engine] })
  return warn ? <span className="nav-warn" role="img" aria-label={what} data-tip={what} /> : null
}

export function SettingsNav({
  tabs,
  activeTab,
  onTab,
  archivedCount
}: {
  tabs: SettingsTab[]
  activeTab: SettingsTab
  onTab: (t: SettingsTab) => void
  archivedCount: number
}) {
  return (
    <>
      {tabs.map((t, i) => {
        const engine = ENGINE_TAB[t]
        const Mark = engine && ENGINE_MARK[engine]
        const rule = i > 0 && EXT_TABS.has(t) !== EXT_TABS.has(tabs[i - 1]!)
        return (
          <Fragment key={t}>
            {rule && <div className="nav-rule" role="separator" />}
            <button
              className={`nav-row${engine ? ' nav-sub' : ''}${activeTab === t ? ' here' : ''}`}
              data-testid={TEST_IDS.settingsNavRow}
              aria-current={activeTab === t ? 'true' : undefined}
              onClick={() => onTab(t)}
            >
              {Mark && <Mark aria-hidden />}
              {TAB_TITLE[t]}
              {engine && <NavWarn engine={engine} />}
              {t === 'archivedproj' && archivedCount > 0 && <span className="nav-count">{archivedCount}</span>}
            </button>
          </Fragment>
        )
      })}
    </>
  )
}
