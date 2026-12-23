// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardActor } from '@shared/protocol'
import { useT } from '../../../i18n'
import { ENGINE_MARK } from '../../icons'
import { useLive } from '../BoardCard'
import { boardSessionEngine, useBoard, useBoardHost } from '../board-host'

export function SessionMark({ sessionId }: { sessionId: string }) {
  const engine = useBoard((s) => boardSessionEngine(s, sessionId))
  const Mark = ENGINE_MARK[engine]
  return <Mark className="bd-eng" />
}

export function BoardItemSession({ session }: { session: Extract<BoardActor, { kind: 'session' }> }) {
  const t = useT()
  const host = useBoardHost()
  const live = useLive(session)
  return (
    <button className="bdi-sess" data-tip={t('board-item.who.openSession', { name: session.name })} onClick={() => host.openSession(session.sessionId)}>
      <SessionMark sessionId={session.sessionId} />
      <span className="bdi-sessnm">{session.name}</span>
      {live !== 'idle' && <span className={`bd-live ${live}`} data-tip={t(live === 'run' ? 'board.card.running' : 'board.card.waitsOnYou')} />}
    </button>
  )
}
