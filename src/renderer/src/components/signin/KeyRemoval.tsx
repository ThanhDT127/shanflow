// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useT } from '../../i18n'
import { useStore } from '../../store'

export function KeyRemoval({ next }: { next?: string | undefined }) {
  const stuck = useStore((s) => s.keyStuck)
  const t = useT()
  if (stuck)
    return (
      <p className="si-err" role="alert">
        {t('settings.key.notRemoved')}
      </p>
    )
  return <p>{next ? t('settings.key.removesThen', { login: next }) : t('settings.key.removes')}</p>
}
