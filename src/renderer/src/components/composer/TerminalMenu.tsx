// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { TerminalInfo } from '@shared/protocol'
import { Terminal } from '../icons'
import { Facts } from '../lib/FactDot'
import { getT, useT } from '../../i18n'

export function terminalState(t: TerminalInfo): string {
  if (t.exit) return getT()('composer.term.exited', { code: String(t.exit.code ?? '?') })
  return getT()(t.busy ? 'composer.term.live' : 'composer.term.idle')
}

export function TerminalMenu({
  items,
  hi,
  setHi,
  onPick
}: {
  items: TerminalInfo[]
  hi: number
  setHi: (i: number) => void
  onPick: (i: number) => void
}) {
  const tr = useT()
  return (
    <div className="mention-pop term-pop">
      <div className="cp-list" id="composer-menu" role="listbox" aria-label={tr('composer.term.title')}>
        <div className="cp-group">
          <div className="cp-gh">
            {tr('composer.term.title')} <span className="n">{items.length}</span>
          </div>
          <div className="cp-rows">
            {items.map((t, i) => (
              <div
                key={t.terminalId}
                id={`mention-opt-${i}`}
                role="option"
                aria-selected={i === hi}
                className={`cp-opt${i === hi ? ' sel' : ''}`}
                data-tip={t.cwd}
                onMouseEnter={() => setHi(i)}
                onMouseDown={(e) => {
                  e.preventDefault()
                  onPick(i)
                }}
              >
                <span className="gi gi-terminal">
                  <Terminal />
                </span>
                <span className="ot">{t.name}</span>
                <span className="op">
                  <Facts text={terminalState(t)} />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
