// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEngine, BaseEvent } from './domain'
import type { ApprovalKind } from './permissions'

export const COMPUTER_APPROVAL_KINDS = ['computerEnable', 'computerApps', 'computerAccess'] as const satisfies readonly ApprovalKind[]
export type ComputerKind = typeof COMPUTER_APPROVAL_KINDS[number]
export const isComputerApproval = (kind: ApprovalKind | undefined): kind is ComputerKind =>
  COMPUTER_APPROVAL_KINDS.some((k) => k === kind)

export type ComputerAppWarning =
  | 'runs-commands'
  | 'files'
  | 'system-settings'
  | 'passwords'
  | 'moves-money'
  | 'sign-in-codes'
  | 'signed-in-sites'

export interface ComputerApp {
  id: string
  name: string
  warning?: ComputerAppWarning
}

export type ComputerPermission = 'accessibility' | 'screen'

export interface ComputerCardFacts {
  apps?: ComputerApp[]
  missing?: ComputerPermission[]
}

export type ComputerUseEvent = BaseEvent & { type: 'computer.using'; engine: AgentEngine; using: boolean }

export interface ComputerUseApi {
  openComputerPermission(permission: ComputerPermission): Promise<void>
  quitAndReopen(): Promise<void>
}
