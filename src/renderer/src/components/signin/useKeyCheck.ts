// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, useState } from 'react'
import type { KeySaveOutcome } from '@shared/protocol'
import { useStore } from '../../store'
import { useSignInAttempt, type SignInResult } from './useSignInAttempt'

export type KeyStep = 'before' | 'checking' | 'refused' | 'failed' | 'unchecked'

const RESULT: Record<KeySaveOutcome, SignInResult> = { saved: 'ok', unchecked: 'ok', refused: 'failed', cancelled: 'cancelled' }

export function useKeyCheck({ counted, close }: { counted: boolean; close: () => void }): { step: KeyStep; save: (key: string) => void } {
  const [step, setStep] = useState<KeyStep>('before')
  const setProviderKey = useStore((s) => s.setProviderKey)
  const cancelProviderKey = useStore((s) => s.cancelProviderKey)
  const checking = useRef(false)
  const attempt = useSignInAttempt(() => false)

  useEffect(
    () => () => {
      if (!checking.current) return
      checking.current = false
      void cancelProviderKey('claude')
    },
    [cancelProviderKey]
  )

  const settle = (result: SignInResult, next: KeyStep | null): void => {
    if (!checking.current) return
    checking.current = false
    attempt.end(result)
    if (next) setStep(next)
    else close()
  }

  const save = (key: string): void => {
    if (counted) attempt.start('api-key')
    checking.current = true
    setStep('checking')
    void setProviderKey('claude', key).then(
      (outcome) => settle(RESULT[outcome], outcome === 'refused' || outcome === 'unchecked' ? outcome : null),
      () => settle('failed', 'failed')
    )
  }

  return { step, save }
}
