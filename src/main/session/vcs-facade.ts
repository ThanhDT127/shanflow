// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type {
  BranchChanges,
  BranchInfo,
  ChangesSummary,
  DiffIgnore,
  FileVsBranch,
  GitLogPage,
  HistoryItem,
  ModelId,
  PrDraft,
  PrParticipant,
  PushFixRequest,
  PushFixResult,
  PushResult,
  RecapMode,
  RecapResult,
  Session,
  VcsActionResult,
  VcsState
} from '@shared/protocol'
import { isAbsolute, relative, resolve, sep } from 'path'
import { tmpdir } from 'os'
import { randomUUID } from 'crypto'
import { sessionRoot } from '@shared/protocol'
import { isCommitSha, isSafeBranchName } from '@shared/nesting'
import { sessionEngine } from '@shared/engines'
import { buildDraftPrPrompt, buildDraftPrompt, cleanMessage, parsePr } from '../prompts/drafts'
import type { Ports } from '../ports'
import { isFilesRoot } from './files-root'
import type { TurnConfigResolver } from './turn/turn-config'

const MAX_RECAP_FILES = 80

type VcsFacadePorts = Pick<
  Ports,
  'changes' | 'vcs' | 'agent' | 'sessionStore' | 'projectStore' | 'transcripts' | 'settings' | 'urlOpener' | 'crossAgents'
>

const DRAFT_TIMEOUT_MS = 60_000

type Refused = Extract<VcsActionResult, { kind: 'refused' }>

export interface VcsFacadeHost {
  requireSession(sessionId: string): Session
  hasActiveTurn(sessionId: string): boolean
  config: Pick<TurnConfigResolver, 'effectiveOptions' | 'helperRun'>
  onReviewSignal?: ((sessionId: string, phase: 'start' | 'recompute') => void) | undefined
}

export class VcsFacade {
  public constructor(
    private ports: VcsFacadePorts,
    private host: VcsFacadeHost
  ) {}

  private reviewIgnore(): DiffIgnore {
    return this.ports.settings.getSettings().reviewDiffIgnore
  }

  public async getChanges(sessionId: string): Promise<ChangesSummary> {
    const session = this.host.requireSession(sessionId)
    return this.ports.changes.getChanges(sessionRoot(session), this.reviewIgnore())
  }

  public async gitBranch(sessionId: string): Promise<string | null> {
    const session = this.host.requireSession(sessionId)
    return this.ports.changes.gitBranch(sessionRoot(session))
  }

  public async listBranches(sessionId: string): Promise<BranchInfo[]> {
    const session = this.host.requireSession(sessionId)
    return this.ports.changes.listBranches(sessionRoot(session))
  }

  public async getBranchChanges(sessionId: string, base: string): Promise<BranchChanges> {
    const session = this.host.requireSession(sessionId)
    return this.ports.changes.getBranchChanges(sessionRoot(session), base, this.reviewIgnore())
  }

  public async getBranchTipChanges(sessionId: string, branch: string, base: string): Promise<BranchChanges> {
    const session = this.host.requireSession(sessionId)
    if (!isSafeBranchName(branch) || !isSafeBranchName(base)) {
      return { summary: { files: [], additions: 0, deletions: 0, isGit: true }, base, mergeBase: null, reason: 'unknown-ref' }
    }
    return this.ports.changes.branchTipChanges(sessionRoot(session), branch, base)
  }

  public async gitLog(sessionId: string, skip: number): Promise<GitLogPage> {
    const session = this.host.requireSession(sessionId)
    return this.ports.changes.gitLog(sessionRoot(session), { skip: Math.max(0, skip | 0) })
  }

  public async gitFileLog(path: string, skip: number): Promise<GitLogPage> {
    return isAbsolute(path) ? this.ports.changes.fileLog(path, Math.max(0, skip | 0)) : { commits: [], more: false }
  }

  public async gitCommitChanges(sessionId: string, hash: string): Promise<ChangesSummary> {
    const session = this.host.requireSession(sessionId)
    if (!/^[0-9a-f]{4,64}$/i.test(hash)) return { files: [], additions: 0, deletions: 0, isGit: true }
    return this.ports.changes.commitChanges(sessionRoot(session), hash)
  }

  public async listBranchesAt(path: string): Promise<BranchInfo[]> {
    return isAbsolute(path) ? this.ports.changes.listBranchesAt(path) : []
  }

  public async diffFileWithBranch(path: string, branch: string): Promise<FileVsBranch> {
    if (!isAbsolute(path) || !branch || branch.startsWith('-')) return { kind: 'failed', message: 'Not a branch' }
    return this.ports.changes.diffFileWithBranch(path, branch)
  }

  public async readFileAtRef(sessionId: string, ref: string, path: string): Promise<string | null> {
    const root = sessionRoot(this.host.requireSession(sessionId))
    const rel = relative(root, resolve(root, path))
    if (!(isSafeBranchName(ref) || isCommitSha(ref)) || !rel || rel.startsWith('..') || isAbsolute(rel)) return null
    return this.ports.changes.fileAtRef(root, ref, rel.split(sep).join('/'))
  }

  public async recapChanges(sessionId: string, mode: RecapMode): Promise<RecapResult | null> {
    const session = this.ports.sessionStore.getSession(sessionId)
    if (!session) return null
    const summary = await this.ports.changes.getChanges(sessionRoot(session))
    if (!summary.isGit || summary.files.length === 0) return null
    const paths = summary.files.map((f) => f.path)
    const { diff } = await this.ports.vcs.draftContext(sessionRoot(session), paths)
    const lines = summary.files.map((f) => `${f.changeType} ${f.path} +${f.additions} −${f.deletions}`)
    const files =
      lines.length > MAX_RECAP_FILES
        ? [...lines.slice(0, MAX_RECAP_FILES), `…and ${lines.length - MAX_RECAP_FILES} more files`]
        : lines
    const run = this.host.config.helperRun(session)
    return run && this.ports.agent.recapChanges({ mode, diff, files, prompts: await this.recentPrompts(session) }, run)
  }

  private async recentPrompts(session: Session): Promise<string[]> {
    if (!session.agentSessionId) return []
    try {
      const page = await this.ports.transcripts.getHistory(sessionRoot(session), session.agentSessionId)
      return page.items
        .filter((h): h is Extract<HistoryItem, { kind: 'user' }> => h.kind === 'user')
        .map((h) => h.text.trim())
        .filter((t) => t.length > 0)
        .slice(-5)
        .map((t) => (t.length > 300 ? `${t.slice(0, 300)}…` : t))
    } catch {
      return []
    }
  }

  public async probeVcs(sessionId: string): Promise<VcsState> {
    const session = this.ports.sessionStore.getSession(sessionId)
    if (!session) return { git: false, remote: false, gh: false, gitlab: false, branch: null, unpushed: [], head: null }
    return this.ports.vcs.probe(sessionRoot(session))
  }

  public async draftCommit(
    sessionId: string,
    paths: string[]
  ): Promise<{ message: string; costUsd: number } | null> {
    const session = this.ports.sessionStore.getSession(sessionId)
    if (!session) return null
    const ctx = await this.ports.vcs.draftContext(sessionRoot(session), paths)
    const model = this.host.config.effectiveOptions(session).model
    if (sessionEngine(session) === 'claude') {
      const run = this.host.config.helperRun(session, model)
      return run && this.ports.agent.draftCommitMessage(ctx, run)
    }
    const text = await this.draftOnEngine(session, buildDraftPrompt(ctx), model)
    const message = text == null ? null : cleanMessage(text)
    return message ? { message, costUsd: 0 } : null
  }

  public async draftPr(
    sessionId: string,
    base?: string
  ): Promise<{ title: string; body: string; costUsd: number } | null> {
    const session = this.ports.sessionStore.getSession(sessionId)
    if (!session) return null
    const ctx = await this.ports.vcs.prDraftContext(sessionRoot(session), base)
    const model = this.host.config.effectiveOptions(session).model
    if (sessionEngine(session) === 'claude') {
      const run = this.host.config.helperRun(session, model)
      return run && this.ports.agent.draftPr(ctx, run)
    }
    const text = await this.draftOnEngine(session, buildDraftPrPrompt(ctx), model)
    const pr = text == null ? null : parsePr(text)
    return pr ? { ...pr, costUsd: 0 } : null
  }

  private async draftOnEngine(session: Session, prompt: string, model: ModelId): Promise<string | null> {
    const runner = this.ports.crossAgents?.[sessionEngine(session)]
    if (!runner) return null
    const spec = {
      parentSessionId: session.id,
      taskId: `draft-${randomUUID()}`,
      cwd: tmpdir(),
      prompt,
      model,
      effort: 'low' as const,
      signal: AbortSignal.timeout(DRAFT_TIMEOUT_MS)
    }
    const quiet = { emit: (): void => undefined, progress: (): void => undefined }
    const out = await runner.runCrossAgent(spec, quiet).catch(() => null)
    return out?.status === 'completed' ? out.text : null
  }

  public async listPrParticipants(sessionId: string): Promise<PrParticipant[]> {
    const session = this.ports.sessionStore.getSession(sessionId)
    if (!session) return []
    return this.ports.vcs.listPrParticipants(sessionRoot(session))
  }

  public async commitChanges(
    sessionId: string,
    paths: string[],
    message: string
  ): Promise<VcsActionResult> {
    return this.mutate(sessionId, (cwd) => this.ports.vcs.commit(cwd, paths, message))
  }

  public async trackFiles(sessionId: string, paths: string[]): Promise<VcsActionResult> {
    return this.mutate(sessionId, (cwd) => this.ports.vcs.track(cwd, paths))
  }

  public async ignoreFiles(sessionId: string, paths: string[]): Promise<VcsActionResult> {
    return this.mutate(sessionId, (cwd) => this.ports.vcs.ignore(cwd, paths))
  }

  public async ignoreRootFiles(root: string, paths: string[]): Promise<void> {
    if (isFilesRoot(this.ports, root)) await this.ports.vcs.ignore(root, paths)
  }

  public async pushBranch(sessionId: string): Promise<PushResult> {
    const cwd = this.liveRoot(sessionId)
    if (typeof cwd !== 'string') return cwd
    const r = await this.ports.vcs.push(cwd)
    if (r.kind === 'ok') this.host.onReviewSignal?.(sessionId, 'recompute')
    return r
  }

  public async runPushFix(sessionId: string, req: PushFixRequest): Promise<PushFixResult> {
    const cwd = this.liveRoot(sessionId)
    if (typeof cwd !== 'string') return cwd
    const r = await this.ports.vcs.runPushFix(cwd, req)
    if (r.kind === 'ssh-key' || r.kind === 'device-code') await this.ports.urlOpener?.open(r.url).catch(() => {})
    else if (r.kind !== 'signed-in' && r.kind !== 'cancelled') this.host.onReviewSignal?.(sessionId, 'recompute')
    return r
  }

  public async createPr(sessionId: string, draft: PrDraft, onCreated: (output: string) => void): Promise<VcsActionResult> {
    return this.mutate(sessionId, async (cwd) => onCreated(await this.ports.vcs.createPr(cwd, draft)))
  }

  private gate(sessionId: string): string | Refused {
    const cwd = this.liveRoot(sessionId)
    if (typeof cwd === 'string' && this.host.hasActiveTurn(sessionId)) return { kind: 'refused', reason: 'turn-running' }
    return cwd
  }

  private liveRoot(sessionId: string): string | Refused {
    const session = this.ports.sessionStore.getSession(sessionId)
    return session ? sessionRoot(session) : { kind: 'refused', reason: 'session-gone' }
  }

  private async mutate(
    sessionId: string,
    op: (cwd: string) => Promise<void>
  ): Promise<VcsActionResult> {
    const cwd = this.gate(sessionId)
    if (typeof cwd !== 'string') return cwd
    try {
      await op(cwd)
    } catch (e) {
      return { kind: 'failed', message: e instanceof Error ? e.message : String(e) }
    }
    this.host.onReviewSignal?.(sessionId, 'recompute')
    return { kind: 'ok' }
  }
}
