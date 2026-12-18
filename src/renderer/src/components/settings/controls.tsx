// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState, type ReactNode } from 'react'
import { getT } from '../../i18n'
import { Facts } from '../lib/FactDot'
import { Select } from '../controls'

export function InfoDot({ teach }: { teach: string }) {
  return (
    <span className="info-i" role="img" tabIndex={0} data-tip={teach} aria-label={teach}>
      i
    </span>
  )
}

export function SettingRow({
  label,
  teach,
  consq,
  over,
  ctlClass,
  children
}: {
  label: ReactNode
  teach?: string
  consq?: ReactNode
  over?: boolean
  ctlClass?: string | undefined
  children?: ReactNode
}) {
  return (
    <div className={`set-row${over ? ' over' : ''}`} data-teach={teach}>
      <div className="info">
        <span className="lbl-row">
          <b>{label}</b>
          {teach && <InfoDot teach={teach} />}
        </span>
        {consq && (
          <span className="consq">
            {typeof consq === 'string' ? <Facts text={consq} /> : consq}
          </span>
        )}
      </div>
      <div className={`ctl${ctlClass ? ` ${ctlClass}` : ''}`}>{children}</div>
    </div>
  )
}

export const SetEmpty = () => <div className="set-empty">{getT()('settings.controls.empty')}</div>

export function SetGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="set-group">
      <div className="lbl">{label}</div>
      {children}
    </div>
  )
}

export function SideLbl({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div className="side-lbl lbl" data-tip={title}>
      {children}
    </div>
  )
}

export function CascadeSelect({
  value,
  inheritLabel,
  options,
  onChange,
  ariaLabel
}: {
  value: string
  inheritLabel: string
  options: { value: string; label: string }[]
  onChange: (v: string) => void
  ariaLabel: string
}) {
  return (
    <Select
      className={value === '' ? 'cascade-pick inherit' : 'cascade-pick'}
      value={value}
      ariaLabel={ariaLabel}
      options={[{ value: '', label: inheritLabel }, ...options]}
      onChange={onChange}
    />
  )
}

export function ResetLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="reset-link" onClick={onClick}>
      {label}
    </button>
  )
}

export function CascadeNote({ children }: { children: ReactNode }) {
  return <p className="cascade-note">{children}</p>
}

export function ContrastSlider({
  pct,
  minPct,
  maxPct,
  stepPct,
  onPct,
  ariaLabel
}: {
  pct: number
  minPct: number
  maxPct: number
  stepPct: number
  onPct: (pct: number) => void
  ariaLabel: string
}) {
  return (
    <label className="tsize">
      <span className="a dim" aria-hidden="true">
        A
      </span>
      <input
        type="range"
        min={minPct}
        max={maxPct}
        step={stepPct}
        value={pct}
        aria-label={ariaLabel}
        aria-valuetext={pct === 0 ? getT()('settings.controls.contrastDefault') : `+${pct}%`}
        onChange={(e) => onPct(Number(e.target.value))}
      />
      <span className="a lit" aria-hidden="true">
        A
      </span>
      <span className="px">{pct === 0 ? '—' : `+${pct}%`}</span>
    </label>
  )
}

export function TsizeSlider({
  step,
  minStep,
  maxStep,
  readout,
  onStep,
  ariaLabel
}: {
  step: number
  minStep: number
  maxStep: number
  readout: (step: number) => string
  onStep: (step: number) => void
  ariaLabel: string
}) {
  const [held, setHeld] = useState<number | null>(null)
  const shown = held ?? step
  const release = (): void => {
    if (held === null) return
    setHeld(null)
    if (held !== step) onStep(held)
  }
  return (
    <label className="tsize">
      <span className="a sm" aria-hidden="true">
        A
      </span>
      <input
        type="range"
        min={minStep}
        max={maxStep}
        step={1}
        value={shown}
        aria-label={ariaLabel}
        aria-valuetext={readout(shown)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          setHeld(step)
        }}
        onPointerUp={release}
        onLostPointerCapture={release}
        onChange={(e) => {
          const v = Number(e.target.value)
          if (held === null) onStep(v)
          else setHeld(v)
        }}
      />
      <span className="a lg" aria-hidden="true">
        A
      </span>
      <span className="px">{readout(shown)}</span>
    </label>
  )
}

export function PxField({
  value,
  min,
  max,
  onPx,
  ariaLabel
}: {
  value: number
  min: number
  max: number
  onPx: (px: number) => void
  ariaLabel: string
}) {
  return (
    <label className="px-field">
      <input
        className="field"
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        defaultValue={value}
        aria-label={ariaLabel}
        onChange={(e) => {
          const n = Number(e.target.value)
          if (e.target.value !== '' && Number.isInteger(n) && n >= min && n <= max) onPx(n)
        }}
        onBlur={(e) => {
          const n = Math.round(Number(e.target.value))
          const next = e.target.value !== '' && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : value
          e.target.value = String(next)
          if (next !== value) onPx(next)
        }}
      />
      <span className="unit" aria-hidden="true">
        px
      </span>
    </label>
  )
}
