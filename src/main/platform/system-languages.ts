// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { app } from 'electron'
import type { SystemLanguages } from '../ports'

export const electronSystemLanguages: SystemLanguages = {
  preferredSystemLanguages: () => app.getPreferredSystemLanguages()
}
