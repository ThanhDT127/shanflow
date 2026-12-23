// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { McpAuthOutcome } from '@shared/protocol'
import { getT } from '../../i18n'

export type SignInFailed = Extract<McpAuthOutcome, { kind: 'failed' }>

export const signInReason = (out: SignInFailed): string => (out.reason === 'needs-https' ? getT()('settings.mcp.signin.needsHttps') : (out.error ?? ''))
