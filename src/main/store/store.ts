// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { app } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync } from 'fs'
import {
  DEFAULT_WORKSPACE_ID,
  type ExternalEngine,
  type Group,
  type PlanUsageSample,
  type Project,
  type ProjectLink,
  type Session,
  type Workspace,
  type WorkspaceTabs
} from '@shared/protocol'
import type { CachedPlanUsage } from '../ports/plan-usage-cache-store'
import { migrateStore, withoutEphemeralWorkflowTier } from './store-migration'
import { logger } from '../platform/logger'
import { SettingsStore } from './settings-store'
import { SessionsStore } from './sessions'
import { ProjectsStore } from './projects'
import { ProjectLinksStore } from './project-links'
import { WorkspacesStore } from './workspaces'
import { GroupsStore } from './groups'
import { PoliciesStore, type PermissionPolicy } from './policies'
import { BrowserSitesStore, type BrowserSiteGrant } from './browser-sites-store'
import { BrowserHistoryStore } from './browser-history-store'
import { WorktreesMetaStore, type PersistedWorktree } from './worktrees-meta'
import { PlanUsageCacheStore } from './plan-usage-cache'
import { EngineLimitHistoryStore } from './engine-limit-history-store'
import { NearLimitLedgerStore } from './near-limit-ledger'
import { GuidedCodexThreadsStore } from './guided-codex-threads'
import type { NearLimitWarned } from '../ports/near-limit-ledger'
import { atomicWriteSync, loadJsonFileSync, stageAtomicWrite } from '../platform/atomic-write'

export type { PermissionPolicy } from './policies'
export type { PersistedWorktree } from './worktrees-meta'

export interface StoreShape {
  projects: Project[]
  sessions: Session[]
  groups: Group[]
  workspaces: Workspace[]
  workspaceTabs: WorkspaceTabs
  projectLinks: ProjectLink[]
  permissionPolicies: PermissionPolicy[]
  browserSiteGrants: BrowserSiteGrant[]
  hiddenAgentSessionIds: string[]
  settings: Record<string, unknown>
  worktrees: PersistedWorktree[]
  lastPlanUsage?: CachedPlanUsage
  planUsageHistory?: PlanUsageSample[]
  engineLimitHistory?: Partial<Record<ExternalEngine, PlanUsageSample[]>>
  nearLimitWarned?: NearLimitWarned[]
  guidedCodexThreads?: string[]
}

export interface Persistence {
  readonly data: StoreShape
  flush(): void
  withBatch<T>(fn: () => T): T
}

const EMPTY: StoreShape = {
  projects: [],
  sessions: [],
  groups: [],
  workspaces: [],
  workspaceTabs: { openIds: [DEFAULT_WORKSPACE_ID], activeId: DEFAULT_WORKSPACE_ID },
  projectLinks: [],
  permissionPolicies: [],
  browserSiteGrants: [],
  hiddenAgentSessionIds: [],
  settings: {},
  worktrees: []
}

const FLUSH_DELAY_MS = 250
const RETRY_MS = 5_000
const RETRY_LATER_MS = 30_000
const slog = logger('store')

class JsonFileStore implements Persistence {
  private readonly path: string
  public readonly data: StoreShape
  private version = 0
  private savedVersion = 0
  private writing = false
  private timer: ReturnType<typeof setTimeout> | undefined
  private batchDepth = 0
  private failing = false

  public constructor() {
    const dir = app.getPath('userData')
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
    this.path = join(dir, 'app.json')
    this.data = this.load()
    if (migrateStore(this.data)) this.version++
    this.flushNow()
    process.on('exit', () => this.flushNow())
  }

  private load(): StoreShape {
    const loaded = loadJsonFileSync<Partial<StoreShape>>(this.path)
    if (loaded.present) return { ...EMPTY, ...loaded.value }
    return structuredClone(EMPTY)
  }

  public flush(): void {
    this.version++
    if (this.batchDepth === 0) this.timer ??= setTimeout(() => void this.flushInBackground(), FLUSH_DELAY_MS)
  }

  public withBatch<T>(fn: () => T): T {
    this.batchDepth++
    try {
      return fn()
    } finally {
      this.batchDepth--
      if (this.batchDepth === 0) this.flushNow()
    }
  }

  private flushNow(): void {
    clearTimeout(this.timer)
    this.timer = undefined
    if (this.version === this.savedVersion) return
    const version = this.version
    try {
      atomicWriteSync(this.path, this.serialize())
      this.saved(version)
    } catch (err) {
      this.failed(err)
    }
  }

  private async flushInBackground(): Promise<void> {
    this.timer = undefined
    if (this.writing || this.version === this.savedVersion) return
    this.writing = true
    const version = this.version
    try {
      const staged = await stageAtomicWrite(this.path, this.serialize())
      if (this.savedVersion >= version) staged.discard()
      else {
        staged.commit()
        this.saved(version)
      }
    } catch (err) {
      this.failed(err)
    } finally {
      this.writing = false
    }
    if (this.version !== this.savedVersion && this.batchDepth === 0)
      this.timer ??= setTimeout(() => void this.flushInBackground(), FLUSH_DELAY_MS)
  }

  private serialize(): string {
    return JSON.stringify(withoutEphemeralWorkflowTier(this.data))
  }

  private saved(version: number): void {
    this.savedVersion = Math.max(this.savedVersion, version)
    if (this.failing) slog.info('app.json saved again')
    this.failing = false
  }

  private failed(err: unknown): void {
    if (!this.failing) slog.error('app.json not saved; retrying', err)
    clearTimeout(this.timer)
    this.timer = setTimeout(() => this.flushNow(), this.failing ? RETRY_LATER_MS : RETRY_MS)
    this.timer.unref?.()
    this.failing = true
  }
}

export interface Stores {
  settings: SettingsStore
  sessions: SessionsStore
  projects: ProjectsStore
  projectLinks: ProjectLinksStore
  workspaces: WorkspacesStore
  groups: GroupsStore
  policies: PoliciesStore
  browserSites: BrowserSitesStore
  browserHistory: BrowserHistoryStore
  worktreesMeta: WorktreesMetaStore
  planUsageCache: PlanUsageCacheStore
  engineLimitHistory: EngineLimitHistoryStore
  nearLimitLedger: NearLimitLedgerStore
  guidedCodexThreads: GuidedCodexThreadsStore
}

export function createStores(): Stores {
  const persist = new JsonFileStore()
  const settings = new SettingsStore(persist)
  const sessions = new SessionsStore(persist, (id) => settings.dropEphemeralEffort(id), () => settings.getSettings())
  sessions.stampUnstamped()
  return {
    settings,
    sessions,
    projects: new ProjectsStore(persist),
    projectLinks: new ProjectLinksStore(persist),
    workspaces: new WorkspacesStore(persist),
    groups: new GroupsStore(persist),
    policies: new PoliciesStore(persist),
    browserSites: new BrowserSitesStore(persist),
    browserHistory: new BrowserHistoryStore(app.getPath('userData')),
    worktreesMeta: new WorktreesMetaStore(persist),
    planUsageCache: new PlanUsageCacheStore(persist),
    engineLimitHistory: new EngineLimitHistoryStore(persist),
    nearLimitLedger: new NearLimitLedgerStore(persist),
    guidedCodexThreads: new GuidedCodexThreadsStore(persist)
  }
}
