// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEngine, PermissionMode } from '@shared/protocol'
import { capsOf } from '@shared/engines'
import type { MessageKey } from '@shared/i18n'
import { MODE_ORDER, modeLineKey, shownMode } from '@shared/session-words'
import { getT } from '../../i18n'
import { withText } from '../../i18n/lazy'

export interface ModeMarker {
  label: string
  tip: string
}

export interface ModeOption {
  value: PermissionMode
  label: string
  short: string
  desc: string
  danger?: boolean
  marker?: ModeMarker
}

const mode = (value: PermissionMode, desc: MessageKey = `composer.mode.${value}.desc`, extra: Partial<ModeOption> = {}): ModeOption =>
  withText({ value, ...extra }, { label: `composer.mode.${value}.label`, short: `composer.mode.${value}.short`, desc })

export const MODES: ModeOption[] = MODE_ORDER.map((m) => mode(m, undefined, m === 'bypass' ? { danger: true } : {}))

const UNSANDBOXED: ModeMarker = withText({}, { label: 'composer.mode.unsandboxed.label', tip: 'composer.mode.unsandboxed.tip' })

const CODEX_MODES: ModeOption[] = MODE_ORDER.filter((m) => m !== 'plan').map((m) =>
  mode(m, modeLineKey('codex', m), m === 'bypass' ? { danger: true, marker: UNSANDBOXED } : {})
)

const AGY_MODES: ModeOption[] = MODE_ORDER.map((m) => mode(m, modeLineKey('antigravity', m), m === 'bypass' ? { danger: true } : {}))

const ENGINE_MODES: Record<AgentEngine, ModeOption[]> = { claude: MODES, codex: CODEX_MODES, antigravity: AGY_MODES }

export function modesFor(engine: AgentEngine): ModeOption[] {
  const own = capsOf(engine).modes
  return ENGINE_MODES[engine].filter((m) => own.includes(m.value))
}

export function appliesNextTurn(engine: AgentEngine, from: PermissionMode, to: PermissionMode): boolean {
  return from !== to && !capsOf(engine).liveMode
}

export const NEXT_TURN: ModeMarker = withText({}, { label: 'composer.mode.nextTurn.label', tip: 'composer.mode.nextTurn.tip' })

export const reviewLockTeach = (): string => getT()('composer.mode.reviewLock')

export { shownMode }
