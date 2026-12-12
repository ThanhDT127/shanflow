// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../../store'
import { turnRunning } from '../../../store/session-status'
import { sessionEngineOf } from '../../../store/context-window'
import { DEFAULT_CONTEXT_WINDOW, LARGE_CONTEXT_WINDOW } from '@shared/protocol'
import { ComposeBanner } from '../banners/ComposeBanner'
import { useT } from '../../../i18n'

const fmt = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n))
const NEAR = 0.9

export function CompactBanner({ sessionId }: { sessionId: string }) {
  const t = useT()
  const usage = useStore((s) => s.usage[sessionId])
  const compacting = useStore((s) => s.runPhase[sessionId]?.compacting)
  const running = useStore((s) => turnRunning(s, sessionId))
  const compact = useStore((s) => s.compact)
  const external = useStore((s) => sessionEngineOf(s, sessionId) !== 'claude')

  const windowSize = usage && usage.contextWindow > 0 ? usage.contextWindow : DEFAULT_CONTEXT_WINDOW
  const tokens = usage?.contextTokens ?? 0
  const canEscalate = windowSize < LARGE_CONTEXT_WINDOW

  if (external || compacting || running || !canEscalate) return null
  if (tokens < windowSize * NEAR) return null

  const over = tokens >= windowSize
  return (
    <ComposeBanner
      tone={over ? 'danger' : 'warn'}
      word={t(over ? 'thread.compact.banner.full' : 'thread.compact.banner.almost')}
      message={t(over ? 'thread.compact.banner.fullMsg' : 'thread.compact.banner.almostMsg', {
        used: fmt(tokens),
        size: fmt(windowSize)
      })}
      action={{ label: t('thread.compact.banner.now'), onClick: () => compact(sessionId) }}
    />
  )
}
