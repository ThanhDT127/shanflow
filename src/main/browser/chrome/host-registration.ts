// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AppSettings, Project } from '@shared/protocol'
import { usesChrome } from '@shared/browser-levels'
import type { ProjectStore } from '../../ports'
import { logger } from '../../platform/logger'
import { isUsersApp, type BrowserHostRun } from './host-run'
import { NativeHostRegistrar } from './native-host/registrar'

const log = logger('browser/chrome')

export interface HostRegistrar {
  sync(on: boolean): Promise<void>
}

export function browserUseOn(projects: Project[], app: AppSettings): boolean {
  return projects.some((p) => usesChrome(p, app))
}

export interface AppSettingsSource {
  getSettings(): AppSettings
  onSave(listener: () => void): void
}

export class HostRegistration {
  private last: boolean | undefined

  public constructor(
    private readonly projects: ProjectStore,
    private readonly registrar: HostRegistrar,
    private readonly settings: AppSettingsSource
  ) {
    settings.onSave(() => this.refresh())
  }

  public refresh(): void {
    const on = browserUseOn(this.projects.listProjects(), this.settings.getSettings())
    if (on === this.last) return
    this.last = on
    this.registrar.sync(on).catch((err: unknown) => log.warn(`browser host ${on ? 'registration' : 'removal'} failed: ${String(err)}`))
  }

  public store(): ProjectStore {
    const p = this.projects
    return {
      listProjects: () => p.listProjects(),
      getProject: (id) => p.getProject(id),
      findProjectByPath: (path) => p.findProjectByPath(path),
      upsertProject: (project) => {
        p.upsertProject(project)
        this.refresh()
      },
      deleteProject: (id) => {
        p.deleteProject(id)
        this.refresh()
      }
    }
  }
}

export interface RegisteredProjectsOptions extends BrowserHostRun {
  bridge: { setEnabled(on: boolean): void }
}

export function registeredProjects(projects: ProjectStore, settings: AppSettingsSource, opts: RegisteredProjectsOptions): ProjectStore {
  const testHome = opts.platform === 'darwin' ? opts.env['CCUI_NATIVE_HOST_HOME'] : undefined
  if (!isUsersApp(opts) && !testHome) return projects
  const releasedData = opts.env['CCUI_NATIVE_HOST_DEV'] === '1' ? undefined : opts.releasedData
  const registrar = new NativeHostRegistrar({ userData: opts.userData, releasedData, home: testHome || opts.home, platform: opts.platform })
  const sync = (on: boolean): Promise<void> => {
    opts.bridge.setEnabled(on)
    return registrar.sync(on)
  }
  const registration = new HostRegistration(projects, { sync }, settings)
  registration.refresh()
  return registration.store()
}
