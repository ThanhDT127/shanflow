// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef } from 'react'
import type { WorkflowPlan } from '../../store/types'
import { CodeView } from '../../fileviewer/CodeView'
import { copyText } from '../lib/clipboard'
import { Button } from '../controls'
import { useT } from '../../i18n'

const CopyGlyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="8" y="8" width="12" height="12" rx="2" />
    <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
  </svg>
)

function Script({ script }: { script: string }) {
  const t = useT()
  const unused = useRef<HTMLElement>(null)
  return (
    <section className="wfp-sec">
      <div className="wfp-head">
        <span className="cap">{t('schedules.wf.script')}</span>
        <Button small onClick={() => void copyText(script)}>
          <CopyGlyph />
          {t('common.copy')}
        </Button>
      </div>
      <div className="wfp-code">
        <CodeView content={{ kind: 'text', path: 'workflow.js', text: script, lang: 'javascript' }} wrap noVirtual scrollRef={unused} />
      </div>
    </section>
  )
}

export function WorkflowPlanView({ plan }: { plan: WorkflowPlan }) {
  const t = useT()
  return (
    <div className="wfp">
      {plan.description && <p className="wfp-desc">{plan.description}</p>}
      {plan.phases.length > 0 && (
        <section className="wfp-sec">
          <span className="cap">{t('schedules.wf.phases')}</span>
          <ol className="wfp-phases">
            {plan.phases.map((title, i) => (
              <li key={i}>
                <span className="no">{String(i + 1).padStart(2, '0')}</span>
                <span className="t">{title}</span>
                {plan.phaseDetails?.[i] && <span className="d">{plan.phaseDetails[i]}</span>}
              </li>
            ))}
          </ol>
        </section>
      )}
      {plan.script && <Script script={plan.script} />}
    </div>
  )
}
