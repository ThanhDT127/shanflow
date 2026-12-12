// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { CascadeSelect, SettingRow } from './controls'

export function useStyleOptions(): { value: string; label: string }[] {
  const styles = useStore((s) => s.account.claude?.outputStyles) ?? []
  return styles.filter((n) => n !== 'default').map((n) => ({ value: n, label: n }))
}

export function OutputStyleRow() {
  const value = useStore((s) => s.outputStyle)
  const setOutputStyle = useStore((s) => s.setOutputStyle)
  const options = useStyleOptions()
  const t = useT()
  return (
    <SettingRow label={t('settings.outputStyle.label')} teach={t('settings.outputStyle.teach')}>
      <CascadeSelect
        ariaLabel={t('settings.outputStyle.aria')}
        value={value}
        inheritLabel={t('settings.default')}
        options={options}
        onChange={setOutputStyle}
      />
    </SettingRow>
  )
}
