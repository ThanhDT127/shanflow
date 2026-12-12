// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { mkdir, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { extract } from 'tar'
import { logger } from '../../platform/logger'
import { fetchVerified, renameRetrying, type FetchLike } from '../../platform/verified-download'
import { BadVersions } from './bad-versions'
import { codexPackageFor, type CodexPackage } from './pin'

export type { DownloadFailure, FetchLike } from '../../platform/verified-download'
export { DownloadError as CodexDownloadError } from '../../platform/verified-download'

export interface DownloadProgress {
  received(bytes: number): void
  installing(): void
}

export interface CodexDownloadDeps {
  root: string
  fetch: FetchLike
  platform?: string | undefined
  arch?: string | undefined
  pkg?: CodexPackage | undefined
  stallMs?: number | undefined
}

const log = logger('codex/download')
const STALL_MS = 30_000
const VENDOR = /^package\/vendor\/[^/]+\//
const STAGING = '.staging-'
const SHA512 = 'sha512-'

export interface CodexCopy {
  name: string
  path: string
  version: string | undefined
}

export class CodexDownloads {
  public readonly pkg: CodexPackage | undefined
  public readonly bad: BadVersions
  private running: Promise<void> | undefined
  private abort: AbortController | undefined

  public constructor(private readonly deps: CodexDownloadDeps) {
    this.pkg = deps.pkg ?? codexPackageFor(deps.platform ?? process.platform, deps.arch ?? process.arch)
    this.bad = new BadVersions(join(deps.root, 'bad-versions.json'))
    void this.prune((name) => name.startsWith('.'))
  }

  public cancel(): void {
    if (!this.running) return
    this.abort?.abort()
  }

  public busy(): boolean {
    return this.running !== undefined
  }

  public binaries(): string[] {
    const pinned = this.pkg?.name
    return this.copies()
      .filter((copy) => copy.version === undefined || !this.bad.has(copy.version))
      .sort((a, b) => Number(b.name === pinned) - Number(a.name === pinned))
      .map((copy) => copy.path)
  }

  public copies(): CodexCopy[] {
    const platform = this.deps.platform ?? process.platform
    return this.folders()
      .map((name) => ({ name, ...codexLayout(join(this.deps.root, name), platform) }))
      .filter((copy) => existsSync(copy.path))
  }

  public install(progress: DownloadProgress, pkg: CodexPackage | undefined = this.pkg): Promise<void> {
    this.running ??= this.download(progress, pkg, pkg === this.pkg).finally(() => (this.running = undefined))
    return this.running
  }

  public removeExcept(keep: ReadonlySet<string>): Promise<void> {
    return this.prune((name) => !name.startsWith('.') && !keep.has(name))
  }

  private async download(progress: DownloadProgress, pkg: CodexPackage | undefined, replaceOthers: boolean): Promise<void> {
    if (!pkg) throw new Error('There’s no Codex download for this computer.')
    const staging = join(this.deps.root, `${STAGING}${pkg.name}`)
    const out = join(staging, 'out')
    const old = join(staging, 'old')
    await rm(staging, { recursive: true, force: true })
    await mkdir(out, { recursive: true })
    try {
      const archive = join(staging, 'codex.tgz')
      await this.fetchVerified(pkg, archive, (bytes) => progress.received(bytes))
      progress.installing()
      await extract({ file: archive, cwd: out, strip: 3, filter: (path) => VENDOR.test(path) })
      const final = join(this.deps.root, pkg.name)
      const replacing = existsSync(final)
      if (replacing) await renameRetrying(final, old)
      await renameRetrying(out, final).catch(async (err: unknown) => {
        if (replacing) await rename(old, final).catch(() => undefined)
        throw err
      })
      log.info(`downloaded Codex ${pkg.name} into ${final}`)
      if (replaceOthers) await this.prune((name) => name !== pkg.name)
    } finally {
      await rm(staging, { recursive: true, force: true }).catch(() => undefined)
    }
  }

  private fetchVerified(pkg: CodexPackage, archive: string, onBytes: (received: number) => void): Promise<void> {
    const abort = new AbortController()
    this.abort = abort
    const digest = { algo: 'sha512', encoding: 'base64', value: pkg.integrity.slice(SHA512.length) } as const
    const stallMs = this.deps.stallMs ?? STALL_MS
    return fetchVerified({ url: pkg.url, bytes: pkg.bytes, digest }, archive, { fetch: this.deps.fetch, signal: abort.signal, stallMs, onBytes })
  }

  private async prune(drop: (name: string) => boolean): Promise<void> {
    for (const name of this.folders(true).filter(drop)) {
      await rm(join(this.deps.root, name), { recursive: true, force: true }).catch(() => undefined)
    }
  }

  private folders(withHidden = false): string[] {
    try {
      return readdirSync(this.deps.root, { withFileTypes: true })
        .filter((d) => d.isDirectory() && (withHidden || !d.name.startsWith('.')))
        .map((d) => d.name)
    } catch {
      return []
    }
  }
}

export function codexLayout(folder: string, platform: string): Omit<CodexCopy, 'name'> {
  const usual = join(folder, 'bin', platform === 'win32' ? 'codex.exe' : 'codex')
  try {
    const { entrypoint, version } = JSON.parse(readFileSync(join(folder, 'codex-package.json'), 'utf8')) as Record<string, unknown>
    const named = typeof entrypoint === 'string' && entrypoint !== '' && !entrypoint.includes('..')
    return { path: named ? join(folder, entrypoint) : usual, version: typeof version === 'string' && version !== '' ? version : undefined }
  } catch {
    return { path: usual, version: undefined }
  }
}
