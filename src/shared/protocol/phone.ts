// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export const PHONE_AVAILABLE = true

export interface PhoneDevice {
  id: string
  name: string
  pairedAt: number
  lastSeenAt: number
  connected: boolean
  alerts: 'full' | 'plain'
  open: string[]
}

export type PhoneRelayState = 'off' | 'connecting' | 'online' | 'retrying'

export type PhonePairing =
  | { state: 'open'; url: string; expiresAt: number }
  | { state: 'pending'; name: string; verify: string; expiresAt: number }
  | { state: 'expired' }
  | { state: 'paired'; name: string }

export interface PhoneSharing {
  mode: 'all' | 'only'
  projects: string[]
}

export interface PhoneStatus {
  enabled: boolean
  relay: PhoneRelayState
  pairing: PhonePairing | null
  devices: PhoneDevice[]
  sharing: PhoneSharing
  error?: PhoneStartError
  keysReset?: true
}

export type PhoneStartError = 'keys'

export interface PhoneApi {
  phoneStatus(): Promise<PhoneStatus>
  phoneSetEnabled(on: boolean): Promise<void>
  phoneStartPairing(): Promise<{ url: string; expiresAt: number }>
  phoneCancelPairing(): Promise<void>
  phoneApprovePairing(): Promise<void>
  phoneDenyPairing(): Promise<void>
  phoneSetDeviceAlerts(deviceId: string, mode: 'full' | 'plain'): Promise<void>
  phoneRemoveDevice(deviceId: string): Promise<void>
  phoneSetSharing(sharing: PhoneSharing): Promise<void>
}

export type PhoneEvent = { type: 'phone.status'; status: PhoneStatus } | { type: 'phone.via'; sessionId: string; id: string; phone: string }
