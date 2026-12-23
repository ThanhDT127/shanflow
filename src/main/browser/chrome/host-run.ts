// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export interface BrowserHostRun {
  userData: string
  ownProfile: boolean
  releasedData?: string | undefined
  home: string
  platform: NodeJS.Platform
  env: NodeJS.ProcessEnv
}

export const isUsersApp = (run: Pick<BrowserHostRun, 'ownProfile' | 'env'>): boolean => run.ownProfile && run.env['E2E_HEADLESS'] !== '1'
