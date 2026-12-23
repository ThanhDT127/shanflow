// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { UpdateSheetView, UpdateState } from '@shared/protocol'
import type { EventHandlers, Slice } from './kit'
import type { State as StoreState } from '../types'
import { trace } from '../../components/lib/trace'

const api = window.api
const log = trace('store')
const evlog = trace('event')

export interface UpdateSlice {
  updateState: UpdateState | null
  updateSheet: UpdateSheetView | null
  updateRunning: string
  updateSheetShown: string[]
  updateRestarting: boolean
  loadUpdateState(): Promise<void>
  startUpdate(): void
  skipUpdate(): void
  closeUpdateSheet(): void
  restartToUpdate(): void
}

const autoOpens = (s: StoreState, state: UpdateState | null): boolean =>
  !!state?.auto && state.kind === 'available' && !s.updateSheetShown.includes(state.version)

export const restartVersion = (state: UpdateState | null): string | undefined =>
  state?.kind === 'ready' ? state.version : state?.kind === 'downloading' || state?.kind === 'failed' ? state.waiting : undefined

const withState = (s: StoreState, state: UpdateState | null): Partial<StoreState> => ({
  updateState: state,
  ...(restartVersion(state) ? {} : { updateRestarting: false }),
  ...(autoOpens(s, state) ? { updateSheet: 'state', updateSheetShown: [...s.updateSheetShown, state!.version] } : {})
})

export const createUpdateSlice: Slice<UpdateSlice> = (set) => ({
  updateState: null,
  updateSheet: null,
  updateSheetShown: [],
  updateRunning: '',
  updateRestarting: false,

  loadUpdateState: async () => {
    try {
      const state = await api.getUpdateState()
      set((s) => (s.updateState ? {} : withState(s, state)))
    } catch (err) {
      log.warn('getUpdateState-failed', { err: String(err) })
    }
  },

  startUpdate: () => {
    log('startUpdate')
    void api.startUpdate()
  },

  skipUpdate: () => {
    log('skipUpdate')
    set({ updateSheet: null })
    void api.skipUpdate()
  },

  closeUpdateSheet: () => set({ updateSheet: null }),

  restartToUpdate: () => {
    log('restartToUpdate')
    set({ updateRestarting: true, updateSheet: null })
    api.restartToUpdate().catch((err) => {
      log.warn('restartToUpdate-failed', { err: String(err) })
      set({ updateRestarting: false })
    })
  }
})

export const updateEvents: EventHandlers<'update.state' | 'update.sheet'> = {
  'update.state': (set, _get, e) => {
    if (e.state?.kind !== 'downloading') evlog('update.state', { version: e.state?.version, kind: e.state?.kind })
    set((s) => withState(s, e.state))
  },
  'update.sheet': (set, _get, e) => {
    evlog('update.sheet', { view: e.view })
    set((s) => ({
      updateSheet: e.view,
      updateRunning: e.running,
      updateSheetShown: s.updateState ? [...s.updateSheetShown, s.updateState.version] : s.updateSheetShown
    }))
  }
}
