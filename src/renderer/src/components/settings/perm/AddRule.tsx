// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { RuleVerdict } from '@shared/protocol'
import { useT } from '../../../i18n'
import { opt } from '../../../i18n/lazy'
import { onEscape } from '../../lib/overlay/escape'
import { Button, Field, Select } from '../../controls'

const VERDICTS: { value: RuleVerdict; label: string }[] = [
  opt('allow', 'settings.perm.verdict.allow'),
  opt('ask', 'settings.perm.verdict.ask'),
  opt('deny', 'settings.perm.verdict.deny')
]

export function AddRule({ onAdd, onClose }: { onAdd: (verdict: RuleVerdict, rule: string) => void; onClose: () => void }) {
  const t = useT()
  const [verdict, setVerdict] = useState<RuleVerdict>('allow')
  const [rule, setRule] = useState('')
  const text = rule.trim()
  return (
    <form
      className="prm-add"
      onKeyDown={onEscape(onClose)}
      onSubmit={(e) => {
        e.preventDefault()
        if (!text) return
        onAdd(verdict, text)
        onClose()
      }}
    >
      <Select ariaLabel={t('settings.perm.add.verdict')} value={verdict} options={VERDICTS} onChange={(v) => setVerdict(v as RuleVerdict)} />
      <Field
        autoFocus
        className="prm-add-rule"
        aria-label={t('settings.perm.add.rule')}
        placeholder={t('settings.perm.add.placeholder')}
        value={rule}
        onChange={(e) => setRule(e.target.value)}
      />
      <Button small submit disabled={!text}>
        {t('common.add')}
      </Button>
      <Button small variant="ghost" onClick={onClose}>
        {t('common.cancel')}
      </Button>
    </form>
  )
}
