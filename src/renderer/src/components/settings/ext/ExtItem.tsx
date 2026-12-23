// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState, type ReactNode } from 'react'
import { useT } from '../../../i18n'
import { IconButton } from '../../controls'
import { GlobeGlyph } from '../../icons/dock'
import { RailMenu, type MenuPos } from '../../sidebar/RailMenu'
import { TEST_IDS } from '../../../testids'

export type ExtStatus = 'ok' | 'bad' | 'wait' | 'off'

export type ExtMenuEntry = { label: string; run: () => void; danger?: boolean; blocked?: string | undefined } | '-'

export interface ExtItemProps {
  name: string
  naming?: ReactNode
  status?: ExtStatus | undefined
  inline?: string | undefined
  detail?: ReactNode
  detailTone?: 'err' | 'ask' | undefined
  state?: ReactNode
  stateBad?: boolean | undefined
  tip?: string | undefined
  find?: string | undefined
  menu?: readonly ExtMenuEntry[] | undefined
  open?: boolean | undefined
  onOpen?: (() => void) | undefined
  children?: ReactNode
}

export function ExtRemote({ address }: { address: string }) {
  const t = useT()
  return (
    <>
      <span className="sx-globe" role="img" aria-label={t('settings.ext.remote')} data-tip={t('settings.ext.remote')}>
        <GlobeGlyph />
      </span>
      <code>{address}</code>
    </>
  )
}

export function MoreMenu({ entries }: { entries: readonly ExtMenuEntry[] }) {
  const t = useT()
  const [pos, setPos] = useState<MenuPos | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const close = (): void => setPos(null)
  return (
    <>
      <IconButton
        ref={trigger}
        variant="ghost"
        small
        className={`sx-more${pos ? ' open' : ''}`}
        label={t('settings.ext.more')}
        aria-haspopup="menu"
        aria-expanded={!!pos}
        data-testid={TEST_IDS.extItemMore}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setPos(pos ? null : { x: r.right, y: r.bottom, fromKeyboard: e.detail === 0 })
        }}
      >
        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <circle cx="3.5" cy="8" r="1.1" />
          <circle cx="8" cy="8" r="1.1" />
          <circle cx="12.5" cy="8" r="1.1" />
        </svg>
      </IconButton>
      {pos && (
        <RailMenu pos={pos} onClose={close} beside alsoInside={[trigger]}>
          {entries.map((x, i) =>
            x === '-' ? (
              <div key={i} className="rail-div" />
            ) : (
              <button
                key={i}
                type="button"
                className={x.danger ? 'danger' : undefined}
                aria-disabled={x.blocked ? true : undefined}
                data-tip={x.blocked}
                onClick={() => {
                  if (x.blocked) return
                  close()
                  x.run()
                }}
              >
                {x.label}
              </button>
            )
          )}
        </RailMenu>
      )}
    </>
  )
}

export function ExtItem({ name, naming, status, inline, detail, detailTone, state, stateBad, tip, find, menu, open, onOpen, children }: ExtItemProps) {
  return (
    <div className={`sx-i${status ? '' : ' ns'}${onOpen ? ' op' : ''}`} data-testid={TEST_IDS.extItem} data-find={find ?? ''} data-tip={tip}>
      {status && <span className={`sx-s ${status}`} />}
      <div className="sx-t">
        <div className="sx-t1">
          {onOpen && (
            <button type="button" className="sx-cv" aria-expanded={!!open} aria-label={name} onClick={onOpen}>
              <svg viewBox="0 0 10 10" aria-hidden="true">
                <path d="M3.5 2 6.5 5l-3 3" />
              </svg>
            </button>
          )}
          {naming ?? <b>{name}</b>}
          {inline && <span className="sx-in">{inline}</span>}
        </div>
        {detail && <div className={`sx-t2${detailTone ? ` ${detailTone}` : ''}`}>{detail}</div>}
      </div>
      <span className={`sx-m${stateBad ? ' bad' : ''}`}>{state}</span>
      <span className="sx-k">{children}</span>
      {menu ? <MoreMenu entries={menu} /> : <span className="sx-nomore" />}
    </div>
  )
}
