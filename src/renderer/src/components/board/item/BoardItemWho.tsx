// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { AgentEngine, BoardActor, BoardItem } from '@shared/protocol'
import { BOARD_USER } from '@shared/board/board-defaults'
import { useT } from '../../../i18n'
import { ENGINE_MARK } from '../../icons'
import { RailMenu, type MenuPos } from '../../sidebar/RailMenu'
import { useLive } from '../BoardCard'
import { formAt } from '../board-act'
import { boardSessionEngine, useBoard, useBoardHost, useProjectSessions } from '../board-host'
import { boardHolderCommand } from './board-item-facts'
import { BoardItemGlyph } from './BoardItemGlyphs'

function EngineMark({ engine }: { engine: AgentEngine }) {
  const Mark = ENGINE_MARK[engine]
  return <Mark className="bd-eng" />
}

function HolderPicker({ item, pos, onClose }: { item: BoardItem; pos: MenuPos; onClose: () => void }) {
  const t = useT()
  const actOnBoard = useBoard((s) => s.actOnBoard)
  const sessions = useProjectSessions()
  const pick = (holder: BoardActor | null) => () => {
    onClose()
    const command = boardHolderCommand(item, holder)
    if (command) void actOnBoard(command)
  }
  return (
    <RailMenu pos={pos} onClose={onClose} className="ctx-menu bd-menu">
      <button onClick={pick(BOARD_USER)}>{t('board.you')}</button>
      <div className="rail-div" />
      {sessions.map((x) => (
        <button key={x.id} onClick={pick({ kind: 'session', sessionId: x.id, name: x.title })}>
          <EngineMark engine={x.engine} />
          {x.title}
        </button>
      ))}
      <div className="rail-div" />
      <button onClick={pick(null)}>{t('board.nobody')}</button>
    </RailMenu>
  )
}

function HolderName({ holder }: { holder: BoardActor | undefined }) {
  const t = useT()
  const live = useLive(holder)
  const engine = useBoard((s) => (holder?.kind === 'session' ? boardSessionEngine(s, holder.sessionId) : null))
  if (!holder) return <span className="bdi-nobody">{t('board.nobody')}</span>
  if (holder.kind === 'user' || !engine) return <span>{t('board.you')}</span>
  return (
    <>
      <EngineMark engine={engine} />
      <span className="bdi-whonm">{holder.name}</span>
      {live !== 'idle' && <span className={`bd-live ${live}`} data-tip={t(live === 'run' ? 'board.card.running' : 'board.card.waitsOnYou')} />}
    </>
  )
}

export function BoardItemWho({ item }: { item: BoardItem }) {
  const t = useT()
  const [pos, setPos] = useState<MenuPos | null>(null)
  const host = useBoardHost()
  const holder = item.holder
  const togglePicker = (e: React.MouseEvent<HTMLElement>): void => setPos(pos ? null : formAt(e.currentTarget, e.detail === 0))
  return (
    <div className="bdi-who">
      <button
        className="bdi-whoname"
        data-tip={holder?.kind === 'session' ? t('board-item.who.openSession', { name: holder.name }) : t('board-item.who.pick')}
        onClick={(e) => (holder?.kind === 'session' ? host.openSession(holder.sessionId) : togglePicker(e))}
      >
        <HolderName holder={holder} />
      </button>
      <button className="bdi-whopick" aria-label={t('board-item.who.pick')} data-tip={t('board-item.who.pick')} aria-haspopup="menu" aria-expanded={pos !== null} onClick={togglePicker}>
        <BoardItemGlyph kind="chevron" />
      </button>
      {pos && <HolderPicker item={item} pos={pos} onClose={() => setPos(null)} />}
    </div>
  )
}
