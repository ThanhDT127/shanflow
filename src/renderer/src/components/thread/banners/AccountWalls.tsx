// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { isExternalEngine } from '@shared/engines'
import { useStore } from '../../../store'
import { sessionEngineOf } from '../../../store/context-window'
import { claudeSignedOut, liveSignInCard } from '../../../store/sign-in-state'
import type { State } from '../../../store/types'
import { ORG_ENDED_BANNER, SIGNED_OUT_BANNER, TERMS_BANNER } from '../../engines/engine-copy'
import { acceptTermsInClaudeCode } from '../SignInCard'
import { ComposeBanner } from './ComposeBanner'
import { EngineWall } from './EngineWall'
import { useT } from '../../../i18n'

type ClaudeWall = 'signed-out' | 'terms' | 'org-ended' | null

function claudeWall(s: State): ClaudeWall {
  if (s.claudeRefused === 'terms') return 'terms'
  if (!claudeSignedOut(s)) return null
  return s.claudeRefused === 'org-ended' ? 'org-ended' : 'signed-out'
}

export function AccountWalls({ sessionId }: { sessionId: string }) {
  const t = useT()
  const wall = useStore((s) => (liveSignInCard(s.threads[sessionId]) === null ? claudeWall(s) : null))
  const engine = useStore((s) => sessionEngineOf(s, sessionId))
  const notices = useStore((s) => s.noticeBanners[sessionId])
  const dismissNotice = useStore((s) => s.dismissNotice)
  const openSignIn = useStore((s) => s.openSignIn)
  const copy = wall === 'terms' ? TERMS_BANNER : wall === 'org-ended' ? ORG_ENDED_BANNER : SIGNED_OUT_BANNER
  const action =
    wall === 'terms'
      ? { label: t('thread.signIn.acceptTerms'), onClick: () => acceptTermsInClaudeCode(useStore.getState(), sessionId) }
      : { label: t('thread.report.signIn'), onClick: () => openSignIn('thread') }

  return (
    <>
      {isExternalEngine(engine) && <EngineWall sessionId={sessionId} engine={engine} />}
      {wall && engine === 'claude' && <ComposeBanner tone="warn" word={copy.word} message={copy.message} action={action} />}
      {(notices ?? []).map((n) => (
        <ComposeBanner
          key={n.key}
          tone="warn"
          word={t('thread.note.level.notice')}
          message={n.text}
          onDismiss={() => dismissNotice(sessionId, n.key)}
        />
      ))}
    </>
  )
}
