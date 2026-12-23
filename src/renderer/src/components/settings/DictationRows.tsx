// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect } from 'react'
import type { DictationLang } from '@shared/protocol'
import { useStore } from '../../store'
import { useT } from '../../i18n'
import { Button, Segmented } from '../controls'
import { modelSize } from '../composer/dictation/model-size'
import { SetGroup, SettingRow } from './controls'

type LangPick = DictationLang | 'app'

export function DictationRows() {
  const t = useT()
  const model = useStore((s) => s.dictationModel)
  const lang = useStore((s) => s.dictationLanguage)
  useEffect(() => void useStore.getState().loadDictationModel(), [])
  const facts =
    model &&
    (model.state === 'unsupported'
      ? t('settings.dictation.model.unsupported')
      : t(model.state === 'ready' ? 'settings.dictation.model.ready' : 'settings.dictation.model.absent', { size: modelSize(model.bytes) }))
  return (
    <SetGroup label={t('settings.dictation.group')}>
      <SettingRow label={t('settings.dictation.lang.label')} teach={t('settings.dictation.lang.teach')}>
        <Segmented<LangPick>
          ariaLabel={t('settings.dictation.lang.label')}
          options={[
            { value: 'app', label: t('settings.dictation.lang.follow') },
            { value: 'en', label: 'English' },
            { value: 'vi', label: 'Tiếng Việt' }
          ]}
          value={lang ?? 'app'}
          onChange={(v) => useStore.getState().setDictationLanguage(v === 'app' ? null : v)}
        />
      </SettingRow>
      <SettingRow label={t('settings.dictation.model.label')} consq={facts}>
        {model?.state === 'ready' && (
          <Button onClick={() => void useStore.getState().removeDictationModel()}>{t('settings.dictation.model.remove')}</Button>
        )}
      </SettingRow>
    </SetGroup>
  )
}
