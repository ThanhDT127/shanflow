// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { sessionEngineOf } from './context-window'
import type { AgentEngine, AgentEvent, AuthReason, FailureKind } from '@shared/protocol'
import { codexSignInKind, type CodexSignInKind } from '@shared/sign-in-title'
import type { State, ThreadItem } from './types'

export const claudeSignedOut = (s: Pick<State, 'claudeSignedIn' | 'authError'>): boolean =>
  s.claudeSignedIn === false || !!s.authError

export const claudeNeedsSetUp = (s: Pick<State, 'claudeSignedIn' | 'authError' | 'claudeCodeInstalled'>): boolean =>
  claudeSignedOut(s) && !s.claudeCodeInstalled

export function signInNeed(
  s: Pick<State, 'claudeSignedIn' | 'authError' | 'claudeCodeInstalled' | 'engineAuth'>,
  engine: AgentEngine
): 'set-up' | 'sign-in' {
  const state = engine === 'claude' ? undefined : s.engineAuth[engine]?.state
  const missing = engine === 'claude' ? claudeNeedsSetUp(s) : state === 'missing' || state === 'unsupported'
  return missing ? 'set-up' : 'sign-in'
}

export const codexKeyTurnedDown = (s: Pick<State, 'codexKeyRejected' | 'engineAuth'>): boolean =>
  s.engineAuth.codex?.account === 'apiKey' && (s.codexKeyRejected || s.engineAuth.codex.state === 'rejected')

export type SignInCardKind = 'claude' | CodexSignInKind | 'agy-google' | 'agy-verify'

type CardKindOf = (reason: AuthReason | undefined, s: Pick<State, 'engineAuth'>) => SignInCardKind | null

const CARD_KIND: Record<AgentEngine, CardKindOf> = {
  claude: () => 'claude',
  codex: (reason, s) => codexSignInKind(reason, s.engineAuth.codex?.account === 'apiKey'),
  antigravity: (reason) => (reason === 'verify' ? 'agy-verify' : 'agy-google')
}

export function signInCardKind(engine: AgentEngine, reason: AuthReason | undefined, s: Pick<State, 'engineAuth'>): SignInCardKind | null {
  return CARD_KIND[engine](reason, s)
}

export function liveSignInCard(
  thread: readonly ThreadItem[] | undefined,
  isCard: (reason: AuthReason | undefined) => boolean = () => true,
  failure: FailureKind = 'auth'
): string | null {
  for (const it of [...(thread ?? [])].reverse()) {
    if (it.role === 'user') return null
    if (it.role === 'notice' && it.live && it.notice.kind === 'failed' && it.notice.failure === failure) {
      return isCard(it.notice.authReason) ? it.id : null
    }
  }
  return null
}

export function signInWorked(s: State, sid: string): Partial<State> {
  if (s.codexKeyRejected && sessionEngineOf(s, sid) === 'codex') return { codexKeyRejected: false }
  return s.authError && sessionEngineOf(s, sid) === 'claude' ? { authError: null } : {}
}

export function signInFailed(s: State, e: Extract<AgentEvent, { type: 'turn.error' }>): Partial<State> {
  const engine = sessionEngineOf(s, e.sessionId)
  if (engine === 'claude') return { claudeSignedIn: false }
  if (engine !== 'codex') return {}
  const apiKey = s.engineAuth.codex?.account === 'apiKey'
  return { codexFreshLogin: false, codexKeyRejected: apiKey && e.authReason === 'rejected' }
}
