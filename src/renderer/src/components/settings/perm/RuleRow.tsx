// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { MessageKey } from '@shared/i18n'
import type { ClaudeRule, RuleVerdict } from '@shared/protocol'
import { useT } from '../../../i18n'
import { textRecord } from '../../../i18n/lazy'
import { Lock } from '../../icons/core'
import { ConfirmSheet } from '../../sidebar/FamilySheets'
import { MoreMenu } from '../ext/ExtItem'
import { TEST_IDS } from '../../../testids'

export const VERDICT = textRecord({
  allow: 'settings.perm.verdict.allow',
  ask: 'settings.perm.verdict.ask',
  deny: 'settings.perm.verdict.deny'
} as const satisfies Record<RuleVerdict, MessageKey>)

export function ruleMatches(q: string, verdict: RuleVerdict, rule: string): boolean {
  const s = q.trim().toLowerCase()
  return !s || `${VERDICT[verdict]} ${rule}`.toLowerCase().includes(s)
}

export function RuleRow({
  verdict,
  rule,
  locked,
  removeLabel,
  onRemove
}: {
  verdict: RuleVerdict
  rule: string
  locked?: boolean | undefined
  removeLabel?: string | undefined
  onRemove?: (() => void) | undefined
}) {
  const t = useT()
  return (
    <div className="sx-i ns" data-testid={TEST_IDS.permRule} data-find={rule}>
      <div className="sx-t">
        <div className="sx-t1">
          <span className={`prm-vd ${verdict}`}>{VERDICT[verdict]}</span>
          <code className="prm-rule">{rule}</code>
        </div>
      </div>
      <span className="sx-m" />
      <span className="sx-k">
        {locked && (
          <span className="sx-lock" role="img" aria-label={t('settings.perm.locked')} data-tip={t('settings.perm.locked')}>
            <Lock />
          </span>
        )}
      </span>
      {onRemove ? <MoreMenu entries={[{ label: removeLabel ?? t('common.remove'), run: onRemove, danger: true }]} /> : <span className="sx-nomore" />}
    </div>
  )
}

export function QuietRow({ children }: { children: string }) {
  return (
    <div className="sx-i ns">
      <div className="sx-t">
        <div className="sx-t1 prm-q">{children}</div>
      </div>
      <span className="sx-m" />
      <span className="sx-k" />
      <span className="sx-nomore" />
    </div>
  )
}

export function RemoveRuleSheet({ rule, onRemove, onClose }: { rule: ClaudeRule; onRemove: () => void; onClose: () => void }) {
  const t = useT()
  const head = t('settings.perm.remove.head', { rule: rule.rule })
  return (
    <ConfirmSheet
      label={head}
      head={head}
      body={t(rule.file === 'user' ? 'settings.perm.remove.user' : 'settings.perm.remove.shared')}
      danger={{ label: t('common.remove'), run: onRemove }}
      onClose={onClose}
    />
  )
}
