// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { HandlerContext, HandlersFor } from '../handler-context'

export function phoneHandlers(
  ctx: HandlerContext
): HandlersFor<'phoneStatus' | 'phoneSetEnabled' | 'phoneStartPairing' | 'phoneCancelPairing' | 'phoneRemoveDevice'> {
  return {
    phoneStatus: () => ctx.phone.status(),
    phoneSetEnabled: (on: boolean) => ctx.phone.setEnabled(on === true),
    phoneStartPairing: () => ctx.phone.startPairing(),
    phoneCancelPairing: () => ctx.phone.cancelPairing(),
    phoneRemoveDevice: (deviceId: string) => ctx.phone.removeDevice(deviceId)
  }
}
