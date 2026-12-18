// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export const PHONE_AVAILABLE = false

export interface PhoneDevice {
  id: string
  name: string
  pairedAt: number
  lastSeenAt: number
  connected: boolean
}

export type PhoneRelayState = 'off' | 'connecting' | 'online' | 'retrying'

export type PhonePairing =
  | { state: 'open'; url: string; expiresAt: number }
  | { state: 'expired' }
  | { state: 'paired'; name: string }

export interface PhoneStatus {
  enabled: boolean
  relay: PhoneRelayState
  pairing: PhonePairing | null
  devices: PhoneDevice[]
}

export interface PhoneApi {
  phoneStatus(): Promise<PhoneStatus>
  phoneSetEnabled(on: boolean): Promise<void>
  phoneStartPairing(): Promise<{ url: string; expiresAt: number }>
  phoneCancelPairing(): Promise<void>
  phoneRemoveDevice(deviceId: string): Promise<void>
}

export type PhoneEvent = { type: 'phone.status'; status: PhoneStatus }
