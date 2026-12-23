// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { claudeKeySaved } from '../../store/sign-in-state'
import { KeyForm } from './KeyForm'
import { SheetFrame } from './SheetFrame'

export function KeySheet() {
  return useStore((s) => s.keySheet) ? <EnterKey /> : null
}

function EnterKey() {
  const close = useStore((s) => s.closeKeySheet)
  const [replacing] = useState(() => claudeKeySaved(useStore.getState()))
  const t = useT()
  return (
    <SheetFrame title={t(replacing ? 'chrome.engine.useAnotherKey' : 'settings.key.toKey')} onClose={close}>
      <KeyForm close={close} />
    </SheetFrame>
  )
}
