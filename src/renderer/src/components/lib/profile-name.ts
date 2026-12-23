// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BrowserProfile } from '@shared/protocol'

export const profileName = (p: BrowserProfile): { name: string; inline: string | undefined } => ({
  name: p.name ?? p.label,
  inline: p.name && p.name !== p.label ? p.browser : undefined
})
