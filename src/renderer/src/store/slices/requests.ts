// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { CreatedRequests, RequestsHome } from '@shared/protocol'
import type { EventHandlers, Slice } from './kit'

const api = window.api

export interface RequestsSlice {
  createdRequests: CreatedRequests
  requestProjects: ReadonlySet<string>
  requestsHomes: Record<string, RequestsHome | null>
  loadRequests(): Promise<void>
  loadRequestsHome(projectId: string): Promise<void>
}

const listed = ({ requests, unread }: CreatedRequests): Pick<RequestsSlice, 'createdRequests' | 'requestProjects'> => ({
  createdRequests: { requests, unread },
  requestProjects: new Set(requests.map((r) => r.projectId))
})

export const createRequestsSlice: Slice<RequestsSlice> = (set) => ({
  ...listed({ requests: [], unread: {} }),
  requestsHomes: {},
  loadRequests: async () => set(listed(await api.listRequests())),
  loadRequestsHome: async (projectId) => {
    const home = await api.requestsHome(projectId)
    set((s) => ({ requestsHomes: { ...s.requestsHomes, [projectId]: home } }))
  }
})

export const requestEvents: EventHandlers<'requests.changed'> = {
  'requests.changed': (set, _get, e) => set(listed(e))
}
