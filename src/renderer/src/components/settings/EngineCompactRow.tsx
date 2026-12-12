// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { ENGINE_COMPACT_DEFAULT, ENGINE_COMPACT_STOPS, type ExternalEngine } from '@shared/protocol'
import { ENGINES, ENGINE_NAME } from '@shared/engines'
import { getT, useT } from '../../i18n'
import { useStore } from '../../store'
import { trace } from '../lib/trace'
import { fmtCeiling } from './ceiling'
import { CascadeSelect, SetGroup, SettingRow } from './controls'

const log = trace('settings')

export const stopOptions = (engine: ExternalEngine): { value: string; label: string }[] =>
  ENGINE_COMPACT_STOPS[engine].map((n) => ({ value: String(n), label: fmtCeiling(n) }))

export const thresholdLabel = (engine: ExternalEngine, n: number): string => (n ? fmtCeiling(n) : getT()('settings.compact.own', { engine: ENGINE_NAME[engine] }))

export const compactTeach = (engine: ExternalEngine): string =>
  getT()(ENGINE_COMPACT_DEFAULT[engine] ? 'settings.compact.teachDefault' : 'settings.compact.teach', { engine: ENGINE_NAME[engine] })

export function EngineCompactGroup({ engine }: { engine: ExternalEngine }) {
  const value = useStore((s) => s[ENGINES[engine].settingsKeys!.compact])
  const setCompactAt = useStore((s) => s.setEngineCompactAt)
  const t = useT()
  return (
    <SetGroup label={t('settings.compact.group')}>
      <SettingRow label={t('settings.compact.label')} teach={compactTeach(engine)}>
        <CascadeSelect
          ariaLabel={t('settings.compact.aria', { engine: ENGINE_NAME[engine] })}
          value={value ? String(value) : ''}
          inheritLabel={t('settings.defaultOf', { value: thresholdLabel(engine, ENGINE_COMPACT_DEFAULT[engine]) })}
          options={stopOptions(engine)}
          onChange={(v) => {
            log('write', { scope: 'app', key: ENGINES[engine].settingsKeys!.compact, value: v })
            setCompactAt(engine, v ? Number(v) : 0)
          }}
        />
      </SettingRow>
    </SetGroup>
  )
}
