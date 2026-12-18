// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export interface BrowserLevel {
  browserKeepCookies?: boolean | undefined
  browserChrome?: boolean | undefined
}

export const keepsCookies = (project: BrowserLevel | undefined, app: BrowserLevel): boolean =>
  project?.browserKeepCookies ?? app.browserKeepCookies ?? true

export const usesChrome = (project: BrowserLevel | undefined, app: BrowserLevel): boolean =>
  project?.browserChrome ?? app.browserChrome ?? true
