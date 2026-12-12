// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { existsSync } from 'node:fs'
import type { EngineAuth } from '@shared/protocol'
import { logger } from '../../platform/logger'
import { launchVersionPolicy, resolveLaunchSpec } from '../env'
import { CodexWontRunError } from '../errors'
import type { AuthMonitor } from '../m3-seams'
import type { CodexEngineDeps } from '../engine-deps'
import type { CodexLaunchSpec, CodexServerHandle } from '../server/supervisor'
import { compareVersions } from '../version'
import { installAndRebind } from './install-flow'
import { codexLayout } from './installer'
import { CodexUpdater } from './updater'

export type CodexInstallsDeps = Pick<CodexEngineDeps, 'downloads' | 'bundledCodex' | 'releaseKey' | 'modelsFile' | 'launch' | 'resolveLaunch'>

export interface InstallsServer {
  current(): CodexServerHandle | undefined
  binaryChanged(): Promise<unknown>
}

const log = logger('codex/installs')

export class CodexInstalls {
  private launched: CodexLaunchSpec | undefined
  private readonly updater: CodexUpdater | undefined

  public constructor(
    private readonly deps: CodexInstallsDeps,
    server: InstallsServer
  ) {
    const { downloads, releaseKey, modelsFile } = deps
    if (!downloads || !releaseKey) return
    this.updater = new CodexUpdater({
      downloads,
      publicKey: releaseKey,
      target: `${process.platform}-${process.arch}`,
      policy: launchVersionPolicy(deps.launch),
      ours: () => this.ours(),
      used: () => modelsFile !== undefined && existsSync(modelsFile),
      running: () => server.current()?.binary,
      landed: () => (server.current() ? server.binaryChanged() : Promise.resolve())
    })
  }

  public async launchSpec(settingBinary: string | undefined): Promise<CodexLaunchSpec> {
    const own = { bundledBinary: this.bundled()?.path, managedBinaries: this.deps.downloads?.binaries() }
    this.launched = await (this.deps.resolveLaunch?.() ?? resolveLaunchSpec({ ...this.deps.launch, settingBinary, ...own }))
    return this.launched
  }

  public startFailed(err: unknown): boolean {
    const spec = this.launched
    if (spec?.source !== 'updated' || !spec.version || !(err instanceof CodexWontRunError)) return false
    log.warn(`codex ${spec.version} (updated) didn't start: falling back to the build before it`)
    return this.deps.downloads?.bad.mark(spec.version) ?? false
  }

  public install(auth: AuthMonitor): Promise<EngineAuth> | undefined {
    return this.deps.downloads && installAndRebind(this.deps.downloads, auth)
  }

  public manifestRead(manifest: unknown): void {
    void this.updater?.offered(manifest)
  }

  private bundled(): { path: string; version: string | undefined } | undefined {
    const dir = this.deps.bundledCodex
    const layout = dir === undefined ? undefined : codexLayout(dir, process.platform)
    return layout && existsSync(layout.path) ? layout : undefined
  }

  private ours(): string | undefined {
    const bundled = this.bundled()
    if (!bundled) return undefined
    const downloads = this.deps.downloads
    const updated = (downloads?.copies() ?? []).map((c) => c.version).filter((v): v is string => v !== undefined && !downloads?.bad.has(v))
    return [bundled.version ?? '0.0.0', ...updated].sort(compareVersions).at(-1)
  }
}
