// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent, CreatedRequests, RequestScope } from '@shared/protocol'
import type { StoredRequest } from '../store/created-requests'
import { parseRequestUrl } from './created-links'
import type { HostFacts, HostsRead } from './host-read'

const REREAD_MS = 15_000
const READ_AT_ONCE = 20
const CLOCK_SKEW_MS = 5 * 60_000

export interface RequestServiceDeps {
  store: { load(): StoredRequest[]; save(requests: readonly StoredRequest[]): void }
  read(urls: string[]): Promise<HostsRead>
  emit(event: AgentEvent): void
  projectOf(sessionId: string): string | undefined
  now?: () => number
}

const inScope = (r: StoredRequest, scope: RequestScope): boolean =>
  'sessionId' in scope ? r.sessionId === scope.sessionId : r.projectId === scope.projectId

export class RequestService {
  private requests: StoredRequest[]
  private unread: CreatedRequests['unread'] = {}
  private readonly readAt = new Map<string, number>()
  private reading: Promise<void> = Promise.resolve()
  private readonly now: () => number

  public constructor(private readonly deps: RequestServiceDeps) {
    this.requests = deps.store.load()
    this.now = deps.now ?? Date.now
  }

  public list(): CreatedRequests {
    return { requests: this.requests.map(({ since: _since, ...r }) => r), unread: this.unread }
  }

  public caught(sessionId: string, urls: string[], since: number): Promise<void> {
    return this.inTurn(async () => {
      const projectId = this.deps.projectOf(sessionId)
      const fresh = urls.filter((url) => !this.requests.some((r) => r.url === url))
      if (!projectId || !fresh.length) return
      const at = this.now()
      const rows = fresh.map((url): StoredRequest => {
        const { host, number } = parseRequestUrl(url)
        return { url, host, number, sessionId, projectId, createdAt: at, since }
      })
      await this.readInto(fresh, rows)
    })
  }

  public refresh(scope: RequestScope): Promise<void> {
    return this.inTurn(async () => {
      const due = this.requests
        .filter((r) => inScope(r, scope))
        .slice(0, READ_AT_ONCE)
        .filter((r) => r.state !== 'merged' && this.now() - (this.readAt.get(r.url) ?? 0) >= REREAD_MS)
      if (due.length) await this.readInto(due.map((r) => r.url))
    })
  }

  public forgetProject(projectId: string): void {
    this.replace(this.requests.filter((r) => r.projectId !== projectId))
  }

  private inTurn(work: () => Promise<void>): Promise<void> {
    this.reading = this.reading.then(work, work)
    return this.reading
  }

  private async readInto(urls: string[], added: StoredRequest[] = []): Promise<void> {
    for (const url of urls) this.readAt.set(url, this.now())
    const { facts, unread } = await this.deps.read(urls)
    const before = JSON.stringify(this.unread)
    this.unread = { ...this.unread, ...unread }
    this.replace([...added, ...this.requests].flatMap((r) => withFacts(r, facts.get(r.url))), JSON.stringify(this.unread) !== before)
  }

  private replace(next: StoredRequest[], unreadChanged = false): void {
    next.sort((a, b) => b.createdAt - a.createdAt)
    const changed = JSON.stringify(next) !== JSON.stringify(this.requests)
    this.requests = next
    if (changed) this.deps.store.save(next)
    if (changed || unreadChanged) this.deps.emit({ type: 'requests.changed', ...this.list() })
  }
}

function withFacts(r: StoredRequest, facts: HostFacts | undefined): StoredRequest[] {
  if (!facts) return [r]
  if (r.since !== undefined && facts.createdAt < r.since - CLOCK_SKEW_MS) return []
  const { since: _since, ...known } = r
  return [{ ...known, ...facts }]
}
