// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type {
  BranchChanges,
  ChangePick,
  ChangesSummary,
  ChangeType,
  DiffIgnore,
  FileChange,
  VcsState
} from '@shared/protocol'
import type { ReviewScope } from '../changes/ScopeChip'
import { getT, type T } from '../../i18n'

export const offBranch = (scope: ReviewScope): string | undefined => (scope.kind === 'branch' ? scope.branch : undefined)

export const CHANGE_STATUS: Record<ChangeType, { word: string; cls: string }> = {
  M: { word: 'modified', cls: '' },
  A: { word: 'new', cls: 'ok' },
  D: { word: 'deleted', cls: 'del' },
  N: { word: 'new · untracked', cls: 'new' },
  R: { word: 'renamed', cls: '' }
}

export interface CommitReceipt {
  count: number
  sha: string | null
  branch: string | null
}

export function commitReceipt(count: number | null, vcs: VcsState | null, show: boolean): CommitReceipt | null {
  if (count == null || !show) return null
  return { count, sha: vcs?.unpushed[0]?.hash ?? vcs?.head ?? null, branch: vcs?.branch ?? null }
}

export function receiptLine(count: number, head: string | null | undefined, t: T = getT()): string {
  return head ? t('review.receipt.withSha', { count, sha: head }) : t('review.receipt.line', { count })
}

export function reviewEmptyLine(o: {
  branchScoped: boolean
  workingSummary: ChangesSummary | null
  fileCount: number
  branchChanges: BranchChanges | null
  base: string
  branch?: string | undefined
}, t: T = getT()): string | null {
  if (!o.branchScoped) {
    if (o.workingSummary && !o.workingSummary.isGit) return t('review.empty.notGit')
    return o.fileCount === 0 ? t('review.empty.noChanges') : null
  }
  if (o.branchChanges == null)
    return o.branch ? t('review.empty.comparingBranch', { branch: o.branch, base: o.base }) : t('review.empty.comparing', { base: o.base })
  if (o.branchChanges.mergeBase == null) {
    return o.branchChanges.reason === 'unknown-ref'
      ? t('review.empty.branchNotFound')
      : t('review.empty.noCommonHistory', { base: o.branchChanges.base })
  }
  if (o.fileCount > 0) return null
  return o.branch ? t('review.empty.noChangesOnBranch', { branch: o.branch }) : t('review.empty.noChangesOnThisBranch')
}

type Run = [firstOld: number, dels: number, firstNew: number, adds: number]

export function changeRuns(f: FileChange): Run[] {
  const runs: Run[] = []
  let run: Run | null = null
  for (const h of f.hunks) {
    if (h.type !== 'del' && h.type !== 'add') {
      if (run) runs.push(run)
      run = null
      continue
    }
    run ??= [-1, 0, -1, 0]
    if (h.type === 'del') {
      if (run[1]++ === 0) run[0] = h.oldNo ?? -1
    } else if (run[3]++ === 0) run[2] = h.newNo ?? -1
  }
  if (run) runs.push(run)
  return runs
}

export const countChanges = (f: FileChange): number => changeRuns(f).length

export function supportsChangePick(f: FileChange): boolean {
  if (f.binary || f.truncated || f.changeType !== 'M') return false
  return countChanges(f) > 0
}

export function changeSig(f: FileChange): string {
  return changeRuns(f)
    .map((r) => r.join(':'))
    .join(' ')
}

export function pruneChangeCuration(
  leftOut: Record<string, number[]>,
  sigs: Record<string, string>,
  files: FileChange[]
): { leftOutChanges: Record<string, number[]>; changeSigs: Record<string, string> } {
  const freshSig = new Map(files.map((f) => [f.path, changeSig(f)]))
  const nextLeftOut: Record<string, number[]> = {}
  const nextSigs: Record<string, string> = {}
  for (const [path, out] of Object.entries(leftOut)) {
    const now = freshSig.get(path)
    if (now !== undefined && now === sigs[path]) {
      nextLeftOut[path] = out
      nextSigs[path] = now
    }
  }
  return { leftOutChanges: nextLeftOut, changeSigs: nextSigs }
}

export interface CommitSel {
  included: Set<string>
  leftOutChanges: Record<string, number[]>
}

export function toggleChangeState(
  { included, leftOutChanges }: CommitSel,
  path: string,
  index: number,
  total: number
): CommitSel {
  const out = new Set(included.has(path) ? (leftOutChanges[path] ?? []) : Array.from({ length: total }, (_, i) => i))
  out.has(index) ? out.delete(index) : out.add(index)
  const nextIncluded = new Set(included)
  const next = { ...leftOutChanges }
  if (out.size >= total) {
    nextIncluded.delete(path)
    delete next[path]
  } else if (out.size === 0) {
    nextIncluded.add(path)
    delete next[path]
  } else {
    nextIncluded.add(path)
    next[path] = [...out].sort((a, b) => a - b)
  }
  return { included: nextIncluded, leftOutChanges: next }
}

export function leftOutCount(leftOut: Record<string, number[]>, included: Set<string>): number {
  let n = 0
  for (const [path, out] of Object.entries(leftOut)) if (included.has(path)) n += out.length
  return n
}

export function changePicks(
  workingFiles: FileChange[],
  includedPaths: string[],
  leftOut: Record<string, number[]>,
  ignore: DiffIgnore = 'none'
): { picks: ChangePick[]; partial: boolean } {
  if (ignore !== 'none') {
    return { picks: includedPaths.map((path) => ({ path, changes: 'all' as const })), partial: false }
  }
  const byPath = new Map(workingFiles.map((f) => [f.path, f]))
  const picks: ChangePick[] = []
  let partial = false
  for (const path of includedPaths) {
    const file = byPath.get(path)
    const out = leftOut[path] ?? []
    const total = file ? countChanges(file) : 0
    if (out.length === 0 || total === 0 || !file || !supportsChangePick(file)) {
      picks.push({ path, changes: 'all' })
      continue
    }
    const kept: number[] = []
    for (let i = 0; i < total; i++) if (!out.includes(i)) kept.push(i)
    if (kept.length === 0) continue
    picks.push({ path, changes: kept, total })
    partial = true
  }
  return { picks, partial }
}

export function reconcileIncluded(
  knownPaths: Set<string>,
  included: Set<string>,
  paths: string[]
): { knownPaths: Set<string>; included: Set<string> } {
  const next = new Set<string>()
  for (const p of paths) if (!knownPaths.has(p) || included.has(p)) next.add(p)
  return { knownPaths: new Set(paths), included: next }
}

export function commitActionReasons(o: {
  turnRunning: boolean
  noneSelected: boolean
  emptyMessage: boolean
  hasRemote: boolean
  gh: boolean
  branch: string | null
  unpushedCount: number
}, t: T = getT()): { commit: string | null; push: string | null; pr: string | null } {
  const turn = t('review.reason.turnRunning')
  const commit = o.turnRunning
    ? turn
    : o.noneSelected
      ? t('review.reason.noFiles')
      : o.emptyMessage
        ? t('review.reason.noMessage')
        : null
  const push = !o.hasRemote
    ? t('review.reason.noRemote')
    : o.unpushedCount === 0
      ? t('review.reason.nothingToPush')
      : null
  const pr = o.turnRunning
    ? turn
    : !o.hasRemote
      ? t('review.reason.noRemote')
      : !o.gh
        ? t('review.reason.noGh')
        : o.branch == null
          ? t('review.reason.detached')
          : o.unpushedCount > 0
            ? t('review.reason.pushFirst')
            : null
  return { commit, push, pr }
}

const CODE_EXT = /\.(?:tsx?|jsx?|mjs|cjs|mts|cts)$/
const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function computeBuildNote(
  workingFiles: FileChange[],
  included: Set<string>
): { kept: string; leftOut: string } | null {
  const kept = workingFiles.filter((f) => included.has(f.path) && CODE_EXT.test(f.fileName))
  const left = workingFiles.filter((f) => !included.has(f.path) && CODE_EXT.test(f.fileName))
  if (kept.length === 0 || left.length === 0) return null
  for (const out of left) {
    const base = out.fileName.replace(CODE_EXT, '')
    if (base.length < 3) continue
    const ref = new RegExp(
      `(?:import|require|from)\\b[^'"\`]*['"\`][^'"\`]*(?:^|/)${escapeRegExp(base)}(?:\\.[a-z]+)?['"\`]`
    )
    for (const k of kept) {
      if (k.hunks.some((h) => (h.type === 'add' || h.type === 'ctx') && ref.test(h.text)))
        return { kept: k.fileName, leftOut: out.fileName }
    }
  }
  return null
}
