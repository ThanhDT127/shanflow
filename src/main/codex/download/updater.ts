// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { logger } from '../../platform/logger'
import { compareVersions, versionAccepted, type VersionPolicy } from '../version'
import type { CodexDownloads } from './installer'
import { codexOfferOf } from './offer'

export interface CodexUpdaterDeps {
  downloads: CodexDownloads
  publicKey: string
  target: string
  policy: VersionPolicy
  ours(): string | undefined
  used(): boolean
  running(): string | undefined
  landed(): Promise<unknown>
}

const log = logger('codex/update')
const KEEP = 2
const SILENT = { received: (): void => undefined, installing: (): void => undefined }

export class CodexUpdater {
  private readonly tried = new Set<string>()

  public constructor(private readonly deps: CodexUpdaterDeps) {}

  public async offered(manifest: unknown): Promise<void> {
    const offer = codexOfferOf(manifest, this.deps.target, this.deps.publicKey)
    if (!offer || this.tried.has(offer.kind === 'signed' ? offer.pkg.version : offer.version)) return
    if (offer.kind === 'refused') {
      this.tried.add(offer.version)
      log.warn(`release manifest names Codex ${offer.version} without a valid signature: ignored`)
      return
    }
    const { pkg } = offer
    if (!this.wanted(pkg.version)) return
    this.tried.add(pkg.version)
    try {
      await this.deps.downloads.install(SILENT, pkg)
    } catch (err) {
      log.warn(`codex ${pkg.version} update failed: ${err instanceof Error ? err.message : String(err)}`)
      return
    }
    log.info(`codex ${pkg.version} downloaded`)
    await this.cleanUp()
    await this.deps.landed()
  }

  private wanted(version: string): boolean {
    const ours = this.deps.ours()
    const { downloads } = this.deps
    if (ours === undefined || compareVersions(version, ours) <= 0 || !versionAccepted(version, this.deps.policy)) return false
    return !downloads.bad.has(version) && !downloads.busy() && this.deps.used()
  }

  private cleanUp(): Promise<void> {
    const { downloads } = this.deps
    const copies = downloads.copies()
    const good = copies.flatMap((c) => (c.version !== undefined && !downloads.bad.has(c.version) ? [{ ...c, version: c.version }] : []))
    const keep = new Set(good.sort((a, b) => compareVersions(b.version, a.version)).slice(0, KEEP).map((c) => c.name))
    const running = this.deps.running()
    for (const c of copies) if (c.path === running) keep.add(c.name)
    return downloads.removeExcept(keep)
  }
}
