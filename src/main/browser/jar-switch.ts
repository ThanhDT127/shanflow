// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BrowserPage } from '@shared/protocol'
import type { BrowserJars, KeepCookies } from '../ports'
import type { GuestDriver, GuestOwner } from './guest-driver'
import { partitionFor } from './partition'

export interface JarSwitchDeps {
  pages: { list(): BrowserPage[]; takeOver(pageId: string): void } & Pick<GuestOwner, 'pageFacts'>
  guests: Pick<GuestDriver, 'release' | 'go' | 'attached'>
  remount(page: BrowserPage): void
  jars?: BrowserJars | undefined
  keep?: KeepCookies | undefined
}

const MEMORY_ONLY: BrowserJars & KeepCookies = {
  copyCookies: () => Promise.resolve(),
  clear: () => Promise.resolve(),
  exists: () => false,
  keeps: () => false
}

const REMOUNT_MS = 10_000

export class JarSwitch {
  private readonly jars: BrowserJars
  private readonly keep: KeepCookies

  public constructor(private readonly deps: JarSwitchDeps) {
    this.jars = deps.jars ?? MEMORY_ONLY
    this.keep = deps.keep ?? MEMORY_ONLY
  }

  public async setKeepCookies(projectPaths: string[], on: boolean, save: () => void): Promise<void> {
    const moving = projectPaths.filter((path) => this.keep.keeps(path) !== on)
    for (const path of moving) this.takeOver(path)
    await Promise.all(moving.map((path) => this.moveJar(path, on)))
    save()
    for (const path of moving) {
      const moved = this.takeOver(path)
      for (const page of moved) {
        this.deps.guests.release(page.id)
        this.deps.remount(page)
      }
      if (!on) this.clearOnceRemounted(path, moved)
    }
  }

  private async moveJar(projectPath: string, on: boolean): Promise<void> {
    const memory = partitionFor(projectPath, false)
    const persist = partitionFor(projectPath, true)
    if (on) {
      if (this.pagesOf(projectPath).length) await this.jars.copyCookies(memory, persist)
      return
    }
    await Promise.all([this.jars.exists(persist) ? this.jars.clear(persist) : undefined, this.jars.clear(memory)])
  }

  public async clearData(projectPath: string): Promise<void> {
    this.takeOver(projectPath)
    const persist = partitionFor(projectPath, true)
    const disk = this.jars.exists(persist) ? [this.jars.clear(persist)] : []
    await Promise.all([this.jars.clear(partitionFor(projectPath, false)), ...disk])
    for (const page of this.pagesOf(projectPath)) this.deps.guests.go(page.id, 'reload')
  }

  private clearOnceRemounted(projectPath: string, pages: BrowserPage[]): void {
    void Promise.all(pages.map((p) => this.deps.guests.attached(p.id, REMOUNT_MS)))
      .then(() => (this.keep.keeps(projectPath) ? undefined : this.jars.clear(partitionFor(projectPath, true))))
      .catch(() => undefined)
  }

  private takeOver(projectPath: string): BrowserPage[] {
    for (const page of this.pagesOf(projectPath)) this.deps.pages.takeOver(page.id)
    return this.pagesOf(projectPath)
  }

  private pagesOf(projectPath: string): BrowserPage[] {
    return this.deps.pages.list().filter((p) => this.deps.pages.pageFacts(p.id)?.projectPath === projectPath)
  }
}
