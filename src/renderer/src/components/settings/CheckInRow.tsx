// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState, type KeyboardEvent } from 'react'
import { CHECK_IN_AFTER } from '@shared/protocol'
import { useT } from '../../i18n'
import { trace } from '../lib/trace'
import { cx } from '../controls'

const api = window.api
const log = trace('settings')
const { min, max } = CHECK_IN_AFTER
const clamp = (n: number): number => Math.min(max, Math.max(min, Math.round(n)))
const inRange = (text: string): boolean => text.trim() !== '' && Number.isInteger(Number(text)) && clamp(Number(text)) === Number(text)

export function CheckInRow() {
  const t = useT()
  const [saved, setSaved] = useState<number>(CHECK_IN_AFTER.default)
  const [text, setText] = useState(String(CHECK_IN_AFTER.default))
  useEffect(() => {
    api.getSettings().then((s) => {
      const n = s.checkInAfter ?? CHECK_IN_AFTER.default
      setSaved(n)
      setText(String(n))
    })
  }, [])
  const persist = (n: number): void => {
    if (n === saved) return
    log('write', { scope: 'app', key: 'checkInAfter', value: n })
    setSaved(n)
    void api.saveSettings({ checkInAfter: n })
  }
  const set = (n: number): void => {
    setText(String(n))
    persist(n)
  }
  const snap = (): void => set(text.trim() === '' || !Number.isFinite(Number(text)) ? saved : clamp(Number(text)))
  const onKey = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') snap()
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    e.preventDefault()
    set(clamp(saved + (e.key === 'ArrowUp' ? 1 : -1)))
  }
  const bad = !inRange(text)
  return (
    <div className="sx-head prm-sep">
      <div className="sx-head-t">
        <div className="prm-ci">
          {t('settings.perm.checkIn.before')}{' '}
          <div className={cx('prm-stp', bad && 'bad')} role="group" aria-label={t('settings.perm.checkIn.group')}>
            <button aria-label={t('settings.perm.checkIn.fewer')} data-tip={t('settings.perm.checkIn.fewer')} disabled={saved <= min} onClick={() => set(saved - 1)}>
              −
            </button>
            <input
              value={text}
              inputMode="numeric"
              aria-label={t('settings.perm.checkIn.field')}
              aria-invalid={bad || undefined}
              onChange={(e) => {
                setText(e.target.value)
                if (inRange(e.target.value)) persist(Number(e.target.value))
              }}
              onKeyDown={onKey}
              onBlur={snap}
            />
            <button aria-label={t('settings.perm.checkIn.more')} data-tip={t('settings.perm.checkIn.more')} disabled={saved >= max} onClick={() => set(saved + 1)}>
              +
            </button>
          </div>{' '}
          {t('settings.perm.checkIn.after')}
        </div>
        <span className={bad ? 'prm-warn' : undefined}>
          {bad ? t('settings.perm.checkIn.range', { min: String(min), max: String(max) }) : t('settings.perm.checkIn.line')}
        </span>
      </div>
    </div>
  )
}
