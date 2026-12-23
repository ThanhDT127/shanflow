// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { join } from 'path'
import { readFile } from 'fs/promises'
import { app } from 'electron'
import type { AgentEvent, PrDraft, RequestScope, VcsActionResult } from '@shared/protocol'
import type { Ports } from '../ports'
import { CreateWatch } from '../requests/create-watch'
import { requestLinks } from '../requests/created-links'
import { readHosts } from '../requests/host-read'
import { RequestService } from '../requests/request-service'
import { requestsHomeOf } from '../requests/requests-home'
import { CreatedRequestsStore } from '../store/created-requests'

type CreatePr = (sessionId: string, draft: PrDraft, onCreated: (output: string) => void) => Promise<VcsActionResult>

export function wireRequests(ports: Pick<Ports, 'sessionStore' | 'projectStore'>, emit: (event: AgentEvent) => void) {
  const service = new RequestService({
    store: new CreatedRequestsStore(join(app.getPath('userData'), 'created-requests.json')),
    read: readHosts,
    emit,
    projectOf: (sessionId) => ports.sessionStore.getSession(sessionId)?.projectId
  })
  const watch = new CreateWatch({
    caught: (sessionId, urls, since) => void service.caught(sessionId, urls, since),
    readOutput: (path) => readFile(path, 'utf8')
  })
  return {
    tap: (e: AgentEvent) => watch.tap(e),
    forgetProject: (projectId: string) => service.forgetProject(projectId),
    list: () => service.list(),
    refresh: (scope: RequestScope) => service.refresh(scope),
    home: async (projectId: string) => {
      const project = ports.projectStore.getProject(projectId)
      return project ? requestsHomeOf(project.path) : null
    },
    create: (create: CreatePr, sessionId: string, draft: PrDraft) => {
      const since = Date.now()
      return create(sessionId, draft, (output) => void service.caught(sessionId, requestLinks(output), since))
    }
  }
}

export type RequestWiring = ReturnType<typeof wireRequests>
