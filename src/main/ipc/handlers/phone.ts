// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PhoneSharing } from '@shared/protocol'
import type { HandlerContext, HandlersFor } from '../handler-context'

export function phoneHandlers(
  ctx: HandlerContext
): HandlersFor<'phoneStatus' | 'phoneSetEnabled' | 'phoneStartPairing' | 'phoneCancelPairing' | 'phoneApprovePairing' | 'phoneDenyPairing' | 'phoneRemoveDevice' | 'phoneSetDeviceAlerts' | 'phoneSetSharing'> {
  return {
    phoneStatus: () => ctx.phone.status(),
    phoneSetEnabled: (on: boolean) => ctx.phone.setEnabled(on === true),
    phoneStartPairing: () => ctx.phone.startPairing(),
    phoneCancelPairing: () => ctx.phone.cancelPairing(),
    phoneApprovePairing: () => ctx.phone.approvePairing(),
    phoneDenyPairing: () => ctx.phone.denyPairing(),
    phoneSetDeviceAlerts: (deviceId: string, mode: 'full' | 'plain') => ctx.phone.setDeviceAlerts(deviceId, mode === 'full' ? 'full' : 'plain'),
    phoneRemoveDevice: (deviceId: string) => ctx.phone.removeDevice(deviceId),
    phoneSetSharing: (sharing: PhoneSharing) => ctx.phone.setSharing(sharing)
  }
}
