// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BridgeFn, PhoneApi } from '@shared/protocol'
import { command } from './command'

export const phoneCommands: { [K in keyof PhoneApi]: BridgeFn<K> } = {
  phoneStatus: command('phoneStatus'),
  phoneSetEnabled: command('phoneSetEnabled'),
  phoneStartPairing: command('phoneStartPairing'),
  phoneCancelPairing: command('phoneCancelPairing'),
  phoneApprovePairing: command('phoneApprovePairing'),
  phoneDenyPairing: command('phoneDenyPairing'),
  phoneSetDeviceAlerts: command('phoneSetDeviceAlerts'),
  phoneRemoveDevice: command('phoneRemoveDevice'),
  phoneSetSharing: command('phoneSetSharing')
}
