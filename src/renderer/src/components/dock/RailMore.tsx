// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'
import { useStore } from '../../store'
import { Chat, Layers } from '../icons'
import { RailMenu, type MenuPos } from '../sidebar/RailMenu'
import { chordLabel } from '../lib/chords'
import { runCommand } from '../../shortcuts/router'
import { trace } from '../lib/trace'
import { useT } from '../../i18n'
import { SwitchMark } from '../controls'
import { openRepo, starGlyph } from '../growth/StarAsk'
import { BoardMoreRow } from '../board/BoardMoreRow'

const log = trace('dock')

const ELLIPSIS = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="1" />
    <circle cx="19" cy="12" r="1" />
    <circle cx="5" cy="12" r="1" />
  </svg>
)

export function RailMore({ railRef, onClosed }: { railRef: React.RefObject<HTMLElement | null>; onClosed: () => void }) {
  const t = useT()
  const [pos, setPos] = useState<MenuPos | null>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const sid = useStore((s) => s.activeId)
  const awake = useStore((s) => !!sid && !!s.keepAwake[sid])

  const close = (): void => {
    setPos(null)
    onClosed()
  }
  const run = (id: string): void => {
    log('rail.more', { pick: id })
    close()
    runCommand(id)
  }
  return (
    <>
      <button
        ref={btnRef}
        className="prail-more"
        aria-label={t('common.more')}
        data-tip={t('common.more')}
        aria-haspopup="menu"
        aria-expanded={!!pos}
        onClick={(e) => {
          if (pos) return close()
          const top = e.currentTarget.getBoundingClientRect().top
          setPos({ x: railRef.current!.getBoundingClientRect().left - 4, y: top, fromKeyboard: e.detail === 0 })
        }}
      >
        {ELLIPSIS}
      </button>
      {pos && (
        <RailMenu pos={pos} beside onClose={close} className="ctx-menu prail-menu" alsoInside={[btnRef]}>
          <button onClick={() => run('asides')}>
            <Chat />
            {t('files.rail.more.sideChat')}
            <span className="key">{chordLabel('asides')}</span>
          </button>
          <button onClick={() => run('rail.tasks')}>
            <Layers />
            {t('files.tasks.title')}
            <span className="key">{chordLabel('rail.tasks')}</span>
          </button>
          <BoardMoreRow onPick={close} />
          <div className="rail-div" />
          <button
            className="ka"
            role="menuitemcheckbox"
            aria-checked={awake}
            disabled={!sid}
            onClick={() => {
              log('rail.keepAwake', { on: !awake })
              useStore.getState().toggleKeepAwake(sid!)
            }}
          >
            <span className="ka-txt">
              <span>{t('files.rail.more.keepAwake')}</span>
              <small>{t('files.rail.more.keepAwakeSub')}</small>
            </span>
            <SwitchMark on={awake} />
          </button>
          <div className="rail-div" />
          <button
            onClick={() => {
              log('rail.star')
              close()
              openRepo()
            }}
          >
            {starGlyph}
            {t('files.rail.more.star')}
          </button>
        </RailMenu>
      )}
    </>
  )
}
