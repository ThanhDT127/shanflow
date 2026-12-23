// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { isComputerApproval, type ComputerKind } from '@shared/protocol'
import type {
  ComputerAppWarning,
  ComputerPermission,
  PermissionDecision,
  PermissionRequest
} from '@shared/protocol'
import type { MessageKey } from '@shared/i18n'
import { getT } from '../../../i18n'
import type { ApprovalStatus } from './approval-copy'

export type { ComputerKind } from '@shared/protocol'

export const isComputerCard = (request: PermissionRequest): boolean => isComputerApproval(request.approvalKind)

export const APP_WARNING: Record<ComputerAppWarning, MessageKey> = {
  'runs-commands': 'thread.computer.warning.runsCommands',
  files: 'thread.computer.warning.files',
  'system-settings': 'thread.computer.warning.systemSettings',
  passwords: 'thread.computer.warning.passwords',
  'moves-money': 'thread.computer.warning.movesMoney',
  'sign-in-codes': 'thread.computer.warning.signInCodes',
  'signed-in-sites': 'thread.computer.warning.signedInSites'
}

export const PERMISSIONS: readonly ComputerPermission[] = ['accessibility', 'screen']

export const PERMISSION_NAME: Record<ComputerPermission, MessageKey> = {
  accessibility: 'thread.computer.perm.accessibility',
  screen: 'thread.computer.perm.screen'
}

export const PERMISSION_FOR: Record<ComputerPermission, MessageKey> = {
  accessibility: 'thread.computer.perm.accessibilityFor',
  screen: 'thread.computer.perm.screenFor'
}

export const paneTip = (p: ComputerPermission): string =>
  getT()('thread.computer.paneTip', { pane: getT()(PERMISSION_NAME[p]) })

export const appNames = (request: PermissionRequest): string =>
  (request.computer?.apps ?? []).map((a) => a.name).join(', ')

export function computerTitle(request: PermissionRequest): string {
  switch (request.approvalKind) {
    case 'computerApps':
      return getT()('thread.computer.title.apps', { apps: appNames(request) })
    case 'computerAccess':
      return getT()('thread.computer.title.access')
    default:
      return getT()('thread.computer.title.enable')
  }
}

export const enableLine = (engine: string): string => getT()('thread.computer.enableLine', { engine })

export type ComputerButton = {
  label: MessageKey
  primary?: true
  safe?: true
  tip?: MessageKey
} & ({ decision: PermissionDecision } | { reopen: true })

const TRY_AGAIN: ComputerButton = { label: 'thread.computer.button.tryAgain', decision: 'allow-once', primary: true, tip: 'thread.computer.button.tryAgainTip' }
const REOPEN: ComputerButton = { label: 'thread.computer.button.reopen', reopen: true, primary: true, tip: 'thread.computer.button.reopenTip' }
const CANCEL: ComputerButton = { label: 'common.cancel', decision: 'deny', safe: true }

const COMPUTER_BUTTONS: Record<Exclude<ComputerKind, 'computerAccess'>, ComputerButton[]> = {
  computerEnable: [
    { label: 'thread.computer.button.turnOn', decision: 'allow-session', primary: true },
    { label: 'thread.computer.button.notNow', decision: 'deny', safe: true },
    { label: 'thread.computer.button.turnOff', decision: 'turn-off', tip: 'thread.computer.button.turnOffTip' }
  ],
  computerApps: [
    { label: 'thread.computer.button.allowSession', decision: 'allow-session', primary: true },
    { label: 'common.deny', decision: 'deny', safe: true }
  ]
}

export function computerButtons(request: PermissionRequest): ComputerButton[] {
  const kind = request.approvalKind as ComputerKind
  if (kind !== 'computerAccess') return COMPUTER_BUTTONS[kind]
  const missing = request.computer?.missing ?? []
  const reopenOnly = missing.length === 1 && missing[0] === 'screen'
  return [reopenOnly ? REOPEN : TRY_AGAIN, CANCEL]
}

export function computerNote(request: PermissionRequest, status: ApprovalStatus, decision?: PermissionDecision): string {
  const allowed = status === 'allowed'
  const t = getT()
  switch (request.approvalKind) {
    case 'computerEnable':
      if (allowed) return t('thread.computer.note.turnedOn')
      return t(decision === 'turn-off' ? 'thread.computer.note.turnedOff' : 'thread.computer.button.notNow')
    case 'computerAccess':
      return t(allowed ? 'thread.computer.note.triedAgain' : 'thread.computer.note.cancelled')
    default:
      return t(allowed ? 'thread.approval.allowed.session' : 'thread.approval.denied')
  }
}
