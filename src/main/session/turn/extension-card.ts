// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BrowserProfile } from '@shared/protocol'
import {
  EXTENSION_CONNECTED_NOTE,
  EXTENSION_IN_APP_AGAIN,
  EXTENSION_IN_APP_NOTE,
  EXTENSION_NOT_CHOSEN_NOTE,
  profileChosenNote,
  profileChosenRepeatNote,
  profileConnectedNote
} from '@shared/extension-ask'
import type { Seat } from '../../browser/chrome/session-tabs'
import type { ChromeToolDeps } from '../../browser/chrome/tools'
import type { ChromeExtension, ExtensionAskReply } from '../../ports'
import type { TurnEvents } from './turn-events'
import type { TurnGates } from './turn-seams'

export interface SessionSeat {
  now(sessionId: string): Seat
  take(sessionId: string, profileId: string): BrowserProfile | undefined
}

const IN_APP: Partial<Record<Extract<ExtensionAskReply, string>, string>> = { 'in-app': EXTENSION_IN_APP_NOTE, 'in-app-already': EXTENSION_IN_APP_AGAIN }

export function extensionCard(
  gates: TurnGates,
  ext: ChromeExtension,
  events: TurnEvents,
  seat: SessionSeat
): Pick<ChromeToolDeps, 'askExtension' | 'choose' | 'waitsOnUser'> {
  const asks = gates.extensionAsks
  if (!asks) return {}
  ext.onStatus(() => asks.connected((id) => seat.now(id).at === 'use'))
  events.on('userPrompted', (id, auto) => {
    if (!auto) asks.dismiss(id)
  })

  const missing = (sessionId: string): BrowserProfile | undefined => {
    const now = seat.now(sessionId)
    return now.at === 'missing' && ext.status().profiles.length > 1 ? now.profile : undefined
  }
  const askMissing = async (sessionId: string, profile: BrowserProfile, signal: AbortSignal): Promise<string | undefined> => {
    const reply = await asks.ask(sessionId, signal, { missing: profile.id })
    if (typeof reply === 'object') {
      const taken = seat.take(sessionId, reply.profile)
      return taken && profileChosenRepeatNote(taken.label)
    }
    return reply === 'connected' ? profileConnectedNote(profile.label) : IN_APP[reply]
  }

  return {
    choose: async (sessionId, signal) => {
      if (seat.now(sessionId).at !== 'pick') return undefined
      const reply = await asks.ask(sessionId, signal, 'pick')
      const taken = typeof reply === 'object' ? seat.take(sessionId, reply.profile) : undefined
      if (taken) return { note: profileChosenNote(taken.label) }
      return { refused: (typeof reply === 'string' && IN_APP[reply]) || EXTENSION_NOT_CHOSEN_NOTE }
    },
    askExtension: async (sessionId, signal) => {
      const profile = missing(sessionId)
      if (profile) return askMissing(sessionId, profile, signal)
      if (!ext.status().stores) return undefined
      const reply = await asks.ask(sessionId, signal)
      return reply === 'connected' ? EXTENSION_CONNECTED_NOTE : typeof reply === 'string' ? IN_APP[reply] : undefined
    },
    waitsOnUser: (sessionId) => {
      const { at } = seat.now(sessionId)
      return at === 'pick' || !!missing(sessionId) || (at !== 'use' && !!ext.status().stores)
    }
  }
}
