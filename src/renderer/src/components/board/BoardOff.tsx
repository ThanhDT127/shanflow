// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useBoard } from './board-host'
import { useT } from '../../i18n'
import { Button } from '../controls'

const BARS = [3, 2, 1]

export function BoardOff() {
  const t = useT()
  const actOnBoard = useBoard((s) => s.actOnBoard)
  return (
    <div className="bd-off">
      <div className="bd-pic" aria-hidden="true">
        {BARS.map((n) => (
          <i key={n}>
            {Array.from({ length: n }, (_, k) => (
              <b key={k} />
            ))}
          </i>
        ))}
      </div>
      <span>{t('board.off.line')}</span>
      <Button variant="primary" onClick={() => void actOnBoard({ op: 'switch', on: true })}>
        {t('board.off.turnOn')}
      </Button>
    </div>
  )
}
