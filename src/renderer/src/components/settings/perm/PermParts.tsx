// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { MessageKey } from '@shared/i18n'
import type { ReactNode } from 'react'
import type { PermissionMode } from '@shared/protocol'
import { useT } from '../../../i18n'
import { opt, textRecord } from '../../../i18n/lazy'
import { cx } from '../../controls'

export const MODE_SEG: { value: PermissionMode; label: string }[] = [
  opt('default', 'settings.modeShort.default'),
  opt('acceptEdits', 'settings.modeShort.acceptEdits'),
  opt('plan', 'settings.modeShort.plan'),
  opt('auto', 'settings.modeShort.auto'),
  opt('bypass', 'settings.modeShort.bypass')
]

export const MODE_MEANS = textRecord({
  default: 'settings.perm.means.default',
  acceptEdits: 'settings.perm.means.acceptEdits',
  plan: 'settings.perm.means.plan',
  auto: 'settings.perm.means.auto',
  bypass: 'settings.perm.means.bypass'
} as const satisfies Record<PermissionMode, MessageKey>)

export const modeShort = (m: PermissionMode): string => MODE_SEG.find((o) => o.value === m)?.label ?? m

export function PermBox({ children }: { children: ReactNode }) {
  return (
    <div className="sx-g" data-find="">
      <div className="sx-box prm-box">{children}</div>
    </div>
  )
}

export function PermRow({
  title,
  sub,
  warn,
  dot,
  sep,
  col,
  tip,
  children
}: {
  title: string
  sub?: string | undefined
  warn?: boolean | undefined
  dot?: boolean | undefined
  sep?: boolean | undefined
  col?: boolean | undefined
  tip?: string | undefined
  children?: ReactNode
}) {
  const t = useT()
  return (
    <div className={cx('sx-head', sep && 'prm-sep', col && 'prm-col')} data-tip={tip}>
      <div className="sx-head-t">
        <b>
          {title}
          {dot && <i className="set-dot" role="img" aria-label={t('settings.perm.setHere')} />}
        </b>
        {sub && <span className={warn ? 'prm-warn' : undefined}>{sub}</span>}
      </div>
      {children}
    </div>
  )
}
