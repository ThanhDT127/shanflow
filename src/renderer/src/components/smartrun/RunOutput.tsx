// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment, useEffect, useState } from 'react'
import { useT } from '../../i18n'

export interface RunOutputPart {
  cmd?: string | undefined
  text: string
}

export function RunOutput({ parts, tail, live }: { parts: RunOutputPart[]; tail?: string | undefined; live: boolean }): React.JSX.Element {
  const t = useT()
  const [el, setEl] = useState<HTMLPreElement | null>(null)
  const [stick, setStick] = useState(true)

  useEffect(() => {
    if (el && stick) el.scrollTop = el.scrollHeight
  }, [el, parts, stick])

  return (
    <pre
      ref={setEl}
      className="run-out"
      onScroll={() => {
        if (el) setStick(el.scrollTop + el.clientHeight >= el.scrollHeight - 8)
      }}
    >
      {parts.length === 0 && <span className="dim">{t(live ? 'composer.run.output.waiting' : 'composer.run.output.empty')}</span>}
      {parts.map((p, i) => (
        <Fragment key={i}>
          {i > 0 && !parts[i - 1]!.text.endsWith('\n') && '\n'}
          {p.cmd && <span className="dim">$ {p.cmd}{'\n'}</span>}
          {p.text}
        </Fragment>
      ))}
      {tail && parts.length > 0 && <span className="dim">{`\n${tail}`}</span>}
    </pre>
  )
}
