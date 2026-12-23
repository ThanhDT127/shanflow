// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ModelId } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { trace } from '../lib/trace'
import { SettingRow } from './controls'
import { Select } from '../controls'

const log = trace('settings')

function HelperModelRow() {
  const helperModel = useStore((s) => s.helperModel)
  const setHelperModel = useStore((s) => s.setHelperModel)
  const supportedModels = useStore((s) => s.supportedModels)
  const t = useT()
  return (
    <SettingRow label={t('settings.claude.helper.label')} teach={t('settings.claude.helper.teach')}>
      <Select
        className="cascade-pick"
        value={helperModel}
        ariaLabel={t('settings.claude.helper.label')}
        options={supportedModels
          .filter((m) => !m.value.includes(':')).map((m) => ({ value: m.value, label: m.displayName }))}
        onChange={(v) => {
          log('write', { scope: 'app', key: 'helperModel', value: v })
          setHelperModel(v as ModelId)
        }}
      />
    </SettingRow>
  )
}

export function ClaudeTools() {
  return <HelperModelRow />
}
