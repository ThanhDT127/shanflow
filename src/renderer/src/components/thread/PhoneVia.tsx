// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../store'
import { useT } from '../../i18n'
import { FactDot } from '../lib/FactDot'

export function PhoneVia({ id, className }: { id: string; className?: string }) {
  const t = useT()
  const phone = useStore((s) => s.phoneVia[id])
  if (!phone) return null
  return (
    <span className={className}>
      <FactDot />
      {t('thread.phoneVia', { name: phone })}
    </span>
  )
}
