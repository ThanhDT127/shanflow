// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BinarySource, CodexBinary, ResolveDeps } from './env'
import { compareVersions, versionAccepted, type VersionPolicy } from './version'

export interface OwnCodexPaths {
  bundled?: string | undefined
  copies?: readonly string[] | undefined
}

export interface BinaryCandidate {
  path: string
  source: BinarySource
}

type VersionDeps = Pick<ResolveDeps, 'exists' | 'probeVersion'>

export async function newestAccepted(
  candidates: readonly BinaryCandidate[],
  policy: VersionPolicy,
  deps: VersionDeps
): Promise<CodexBinary | undefined> {
  let best: CodexBinary | undefined
  for (const candidate of candidates) {
    if (!deps.exists(candidate.path)) continue
    const version = await deps.probeVersion(candidate.path)
    if (!version || !versionAccepted(version, policy)) continue
    if (!best || compareVersions(version, best.version) > 0) best = { ...candidate, version }
  }
  return best
}

export async function oursOrTheirs(
  own: OwnCodexPaths,
  theirs: readonly BinaryCandidate[],
  policy: VersionPolicy,
  deps: VersionDeps
): Promise<CodexBinary | undefined> {
  const bundled: BinaryCandidate[] = own.bundled ? [{ path: own.bundled, source: 'bundled' }] : []
  const updated = (own.copies ?? []).map((path): BinaryCandidate => ({ path, source: 'updated' }))
  const ours = await newestAccepted([...bundled, ...updated], policy, deps)
  if (!ours) return undefined
  const user = await newestAccepted(theirs, policy, deps)
  return user && compareVersions(user.version, ours.version) > 0 ? user : ours
}
