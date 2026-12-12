// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { VmMenu, type VmRung } from '../VmMenu'
import { PLACEMENT_ICON } from './icons'
import { LADDER_ORDER, PLACEMENT_LABEL, type PlacementMode } from './mode'
import { getT, useT } from '../../../i18n'

export function switcherTitle(modes: PlacementMode[]): string {
  const labels = modes.map((m) => PLACEMENT_LABEL[m])
  const t = getT()
  if (labels.length <= 1) return t('chrome.placement.label')
  return t('chrome.placement.choices', { list: labels.slice(0, -1).join(', '), last: labels[labels.length - 1]! })
}

export type PlacementWaiting = Partial<Record<PlacementMode, string>>

export interface PlacementControlProps {
  placement: PlacementMode
  allowedModes: PlacementMode[]
  onPlacement: (m: PlacementMode) => void
  label?: string
  waiting?: PlacementWaiting
}

export function placementRungs(placement: PlacementMode, allowedModes: PlacementMode[], waiting?: PlacementWaiting): VmRung[] {
  const offered = LADDER_ORDER.filter((m) => allowedModes.includes(m))
  return offered.map((m, i) => {
    const tip = waiting?.[m]
    return {
      id: m,
      label: PLACEMENT_LABEL[m],
      icon: PLACEMENT_ICON[m],
      checked: placement === m,
      ...(m === 'window' && i > 0 ? { sep: true } : {}),
      ...(tip ? { disabled: { tip } } : {})
    }
  })
}

export function PlacementSwitcher({
  placement,
  allowedModes,
  onPlacement,
  label,
  waiting
}: PlacementControlProps): React.JSX.Element | null {
  const t = useT()
  const rungs = placementRungs(placement, allowedModes, waiting)
  if (rungs.length < 2) return null
  const word = t('chrome.placement.current', { mode: PLACEMENT_LABEL[placement] })
  return (
    <VmMenu
      className="place-dd"
      current={placement}
      rungs={rungs}
      title={word}
      ariaLabel={word}
      label={label ?? t('chrome.placement.label')}
      focusOnOpen
      hoverOpen
      buttonLabel=""
      chevron
      buttonIcon={PLACEMENT_ICON[placement]}
      onPick={(id) => onPlacement(id as PlacementMode)}
    />
  )
}
