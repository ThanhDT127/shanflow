// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ExtensionAskAbout, ExtensionAskPress } from '@shared/protocol'
import { trace } from '../../components/lib/trace'
import type { EventHandlers, Slice } from './kit'

const log = trace('extension-ask')
const api = window.api

export interface ExtensionAsk {
  ids: string[]
  waiting: boolean
  about?: ExtensionAskAbout | undefined
}

export interface ExtensionAskSlice {
  extensionAsks: Record<string, ExtensionAsk>
  pressExtensionAsk(sessionId: string, press: ExtensionAskPress): void
  enterExtensionAsk(sessionId: string): boolean
}

export const createExtensionAskSlice: Slice<ExtensionAskSlice> = (set, get) => ({
  extensionAsks: {},
  pressExtensionAsk: (sessionId, press) => {
    const ask = get().extensionAsks[sessionId]
    const requestId = ask?.ids[0]
    if (!requestId) return
    log('press', { sid: sessionId, requestId, press })
    if (typeof press === 'string' && press !== 'in-app' && !ask.waiting)
      set((s) => ({
        extensionAsks: {
          ...s.extensionAsks,
          [sessionId]: { ...ask, waiting: true }
        }
      }))
    void api
      .chromeExtensionAnswerAsk(requestId, press)
      .catch((err: unknown) => log.warn('press.err', { err: String(err) }))
  },
  enterExtensionAsk: (sessionId) => {
    const ask = get().extensionAsks[sessionId]
    if (!ask || ask.about === 'pick') return false
    get().pressExtensionAsk(sessionId, 'in-app')
    return true
  }
})

export const extensionAskEvents: EventHandlers<'extension.asked' | 'extension.closed'> = {
  'extension.asked': (set, _get, e) =>
    set((s) => {
      const ask = s.extensionAsks[e.sessionId] ?? { ids: [], waiting: false }
      return {
        extensionAsks: {
          ...s.extensionAsks,
          [e.sessionId]: { ...ask, ids: [...ask.ids, e.requestId], about: e.about }
        }
      }
    }),
  'extension.closed': (set, _get, e) =>
    set((s) => {
      const ask = s.extensionAsks[e.sessionId]
      if (!ask?.ids.includes(e.requestId)) return s
      const ids = ask.ids.filter((id) => id !== e.requestId)
      const { [e.sessionId]: _gone, ...rest } = s.extensionAsks
      return {
        extensionAsks: ids.length ? { ...rest, [e.sessionId]: { ...ask, ids } } : rest
      }
    })
}
