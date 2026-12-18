// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ChromeToolDeps } from '../../browser/chrome/tools'
import type { ChromeExtension } from '../../ports'
import type { TurnEvents } from './turn-events'
import type { TurnGates } from './turn-seams'

export function extensionCard(gates: TurnGates, ext: ChromeExtension, events: TurnEvents): Pick<ChromeToolDeps, 'askExtension' | 'waitsOnUser'> {
  const asks = gates.extensionAsks
  if (!asks) return {}
  ext.onStatus((status) => {
    if (status.connected) asks.connected()
  })
  events.on('userPrompted', (id, auto) => {
    if (!auto) asks.dismiss(id)
  })
  return {
    askExtension: (sessionId, signal) => (ext.status().stores ? asks.ask(sessionId, signal) : Promise.resolve('dismissed')),
    waitsOnUser: () => !!ext.status().stores && !ext.status().connected
  }
}
