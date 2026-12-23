// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { SmartRunView } from '@shared/protocol'
import { useStore } from '../../store'
import { InlineConfirm } from '../lib/overlay/InlineConfirm'
import { pendingAsks } from './runMeta'
import { useT } from '../../i18n'
import { Button } from '../controls'

export function SecondConfirm({ run }: { run: SmartRunView }): React.JSX.Element {
  const t = useT()
  const openSmartRunConfirm = useStore((s) => s.openSmartRunConfirm)
  const confirmSmartRun = useStore((s) => s.confirmSmartRun)
  const updateSmartRun = useStore((s) => s.updateSmartRun)
  const [asks] = useState(() => pendingAsks(run))
  const [dontAsk, setDontAsk] = useState(false)
  const red = asks.some((a) => a.destroys)
  const cancel = (): void => openSmartRunConfirm(null)
  const go = (): void => {
    if (dontAsk) updateSmartRun(run.id, { allowed: [...(run.allowed ?? []), ...asks.map((a) => a.step)] })
    confirmSmartRun(run.id)
  }
  const single = asks.length === 1 ? asks[0] : null
  const title = single ? single.ask : t('composer.run.confirm.title', { name: run.name })
  return (
    <div className="pane-body run-empty">
      <InlineConfirm className="second-confirm confirm" label={title.replaceAll('`', '')} onCancel={cancel}>
        <div className="sheet-head">
          <b>{withCode(title)}</b>
        </div>
        {single ? (
          (single.fact || run.consequence) && <div className="sheet-body">{single.fact || run.consequence}</div>
        ) : (
          <div className="ask-list">
            {asks.map((a) => (
              <div className="ask-row" key={a.step}>
                <div className="ask-q">
                  {withCode(a.ask)}
                  {a.fact && <span className="ask-fact">{a.fact}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="sheet-allow">
          <label
            className="dontask"
            data-tip={t(single ? 'composer.run.confirm.untilStep' : 'composer.run.confirm.untilSteps')}
          >
            <input type="checkbox" checked={dontAsk} onChange={(e) => setDontAsk(e.target.checked)} />
            <span className="box" aria-hidden="true">
              <svg className="dontask-tick" viewBox="0 0 12 12" strokeWidth={1.8}>
                <path d="M2 6.5L4.8 9 10 3.5" />
              </svg>
            </span>
            {t('composer.run.confirm.dontAsk')}
          </label>
        </div>
        <Acts
          red={red}
          verb={single ? single.verb : t('composer.run.verb.run')}
          onGo={go}
          onCancel={cancel}
        />
      </InlineConfirm>
    </div>
  )
}

function Acts(p: { red: boolean; verb: string; onGo: () => void; onCancel: () => void }): React.JSX.Element {
  const t = useT()
  const cancel = (
    <Button variant={p.red ? 'default' : 'secondary'} keys={{ key: 'Escape' }} autoFocus={p.red} onClick={p.onCancel}>
      {t('common.cancel')}
    </Button>
  )
  const action = (
    <Button variant={p.red ? 'danger' : 'primary'} autoFocus={!p.red} onClick={p.onGo}>
      {p.verb}
    </Button>
  )
  return (
    <div className="sheet-actions">
      {p.red ? cancel : action}
      {p.red ? action : cancel}
    </div>
  )
}

function withCode(text: string): React.ReactNode[] {
  return text.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))
}
