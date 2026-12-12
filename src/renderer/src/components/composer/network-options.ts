// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEngine, NetworkMode, PermissionMode } from '@shared/protocol'
import type { State } from '../../store/types'
import { getT } from '../../i18n'
import { withText } from '../../i18n/lazy'

export interface NetworkOption {
  value: NetworkMode
  label: string
  desc: string
}

export const NETWORK_OPTIONS: NetworkOption[] = [
  withText({ value: 'off' as const }, { label: 'composer.network.off', desc: 'composer.network.offDesc' }),
  withText({ value: 'on' as const }, { label: 'composer.network.on', desc: 'composer.network.onDesc' })
]

export const NETWORK_TEXT = withText({}, { settingLabel: 'composer.network.settingLabel', projectTeach: 'composer.network.projectTeach' })

export const networkOf = (value: unknown): NetworkMode => (value === 'on' ? 'on' : 'off')

const networkLabel = (mode: NetworkMode): string => getT()(mode === 'on' ? 'composer.network.on' : 'composer.network.off')

export function networkInheritLabel(project: NetworkMode | undefined): string {
  return project === undefined
    ? getT()('composer.network.inheritDefault')
    : getT()('composer.network.inheritProject', { value: networkLabel(networkOf(project)) })
}

type NetworkState = Pick<State, 'activeId' | 'projects' | 'selectedProjectId' | 'effectiveOptions'>

export function shownNetwork(s: NetworkState): NetworkMode {
  if (s.activeId) return networkOf(s.effectiveOptions(s.activeId).network)
  return networkOf(s.projects.find((p) => p.id === s.selectedProjectId)?.settings?.network)
}

export function networkTitleSuffix(engine: AgentEngine, mode: PermissionMode, network: NetworkMode): string {
  return engine === 'codex' && mode !== 'bypass' && network === 'on' ? getT()('composer.network.onSuffix') : ''
}
