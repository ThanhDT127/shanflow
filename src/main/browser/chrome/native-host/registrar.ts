// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { HOST_BROWSERS, MANIFEST_NAME, macBrowserDir, macManifestPath, winHostKey } from './browsers'
import { removeFile, writeIfChanged } from './files'
import { launcherFor, launcherPaths } from './launchers'
import { hostManifest } from './manifest'
import { hostDir } from './paths'
import { systemRegistry, type RegistryPort } from './registry'

export { systemRegistry, type RegistryPort } from './registry'

export interface RegistrarDeps {
  userData: string
  releasedData?: string | undefined
  home: string
  platform: NodeJS.Platform
  registry?: RegistryPort
}

export class NativeHostRegistrar {
  private last: Promise<void> = Promise.resolve()

  public constructor(private readonly deps: RegistrarDeps) {}

  public sync(on: boolean): Promise<void> {
    this.last = this.last.catch(() => undefined).then(() => this.apply(on))
    return this.last
  }

  private async apply(on: boolean): Promise<void> {
    const { platform } = this.deps
    if (platform === 'darwin') return on ? this.registerMac() : this.unregisterMac()
    if (platform === 'win32') return on ? this.registerWindows() : this.unregisterWindows()
  }

  private writeLaunchers(): string {
    const launcher = launcherFor(this.deps.userData, this.deps.platform)
    for (const file of launcher.files) writeIfChanged(file.path, file.text, file.mode)
    return launcher.entry
  }

  private removeLaunchers(): void {
    for (const path of launcherPaths(this.deps.userData)) removeFile(path)
  }

  private registerMac(): void {
    const { home, platform, releasedData } = this.deps
    const manifest = hostManifest(this.writeLaunchers())
    const released = releasedData && launcherFor(releasedData, platform).entry
    for (const browser of HOST_BROWSERS) {
      const path = macManifestPath(home, browser)
      if (!existsSync(macBrowserDir(home, browser)) || (released && manifestEntry(path) === released)) continue
      writeIfChanged(path, manifest)
    }
  }

  private unregisterMac(): void {
    const entry = launcherFor(this.deps.userData, this.deps.platform).entry
    for (const browser of HOST_BROWSERS) {
      const path = macManifestPath(this.deps.home, browser)
      if (manifestEntry(path) === entry) removeFile(path)
    }
    this.removeLaunchers()
  }

  private winManifestPath(userData = this.deps.userData): string {
    return join(hostDir(userData), MANIFEST_NAME)
  }

  private registry(): RegistryPort {
    return this.deps.registry ?? systemRegistry()
  }

  private async registerWindows(): Promise<void> {
    const manifestPath = this.winManifestPath()
    writeIfChanged(manifestPath, hostManifest(this.writeLaunchers()))
    const { releasedData } = this.deps
    const kept = [manifestPath, releasedData && this.winManifestPath(releasedData)]
    const registry = this.registry()
    for (const browser of HOST_BROWSERS) {
      const key = winHostKey(browser)
      const current = await registry.read(key)
      if (!current || !kept.includes(current)) await registry.write(key, manifestPath)
    }
  }

  private async unregisterWindows(): Promise<void> {
    const registry = this.registry()
    const manifestPath = this.winManifestPath()
    for (const browser of HOST_BROWSERS) {
      const key = winHostKey(browser)
      if ((await registry.read(key)) === manifestPath) await registry.remove(key)
    }
    removeFile(manifestPath)
    this.removeLaunchers()
  }
}

function manifestEntry(path: string): string | undefined {
  try {
    return (JSON.parse(readFileSync(path, 'utf8')) as { path?: string }).path
  } catch {
    return undefined
  }
}
