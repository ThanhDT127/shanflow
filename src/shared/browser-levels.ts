// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ProjectBrowserPick } from './protocol'

export interface BrowserLevel {
  browserKeepCookies?: boolean | undefined
  browserChrome?: boolean | undefined
}

export const keepsCookies = (project: BrowserLevel | undefined, app: BrowserLevel): boolean =>
  project?.browserKeepCookies ?? app.browserKeepCookies ?? true

export const usesChrome = (project: BrowserLevel | undefined, app: BrowserLevel): boolean =>
  project?.browserChrome ?? app.browserChrome ?? true

export function profilesOn<T extends { id: string }>(project: ProjectBrowserPick | undefined, profiles: readonly T[]): readonly T[] {
  const on = project?.browserProfiles
  return on ? profiles.filter((p) => on.includes(p.id)) : profiles
}
