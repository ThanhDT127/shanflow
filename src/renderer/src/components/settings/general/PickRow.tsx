// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useT } from '../../../i18n'
import { CascadeSelect } from '../controls'

export function PickRow({
  label,
  line,
  ariaLabel = label,
  value,
  defaultLabel,
  options,
  onChange
}: {
  label: string
  line?: string
  ariaLabel?: string
  value: string
  defaultLabel: string
  options: { value: string; label: string }[]
  onChange: (v: string | null) => void
}) {
  const t = useT()
  return (
    <div className="sx-head pgen-row" data-find="">
      <div className="sx-head-t">
        <b>
          {label}
          {value !== '' && <i className="set-dot" role="img" aria-label={t('settings.pgen.set')} />}
        </b>
        {line && <span>{line}</span>}
      </div>
      <CascadeSelect
        ariaLabel={ariaLabel}
        value={value}
        inheritLabel={defaultLabel}
        options={options}
        onChange={(v) => onChange(v || null)}
      />
    </div>
  )
}
