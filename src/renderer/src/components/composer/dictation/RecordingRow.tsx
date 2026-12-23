// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef } from 'react'
import { useT } from '../../../i18n'
import { keyTip } from '../../lib/chords'
import { LevelTrace } from './level-trace'
import { tipOnceMoved } from './tip-once-moved'

function Trace({ settling }: { settling: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const trace = useRef<LevelTrace | null>(null)
  useEffect(() => {
    trace.current = new LevelTrace(canvas.current!)
    return () => trace.current!.stop()
  }, [])
  useEffect(() => {
    if (settling) trace.current!.freeze()
  }, [settling])
  return <canvas ref={canvas} />
}

export function RecordingRow({ settling, onStop }: { settling: boolean; onStop: () => void }) {
  const t = useT()
  return (
    <>
      <span className={`dict-trace${settling ? ' settling' : ''}`} role="status" aria-label={t('composer.dictation.sr.on')}>
        <Trace settling={settling} />
      </span>
      <button
        type="button"
        className="dict-stop"
        aria-label={t('composer.dictation.stop')}
        data-tip={t('composer.dictation.stop')}
        {...keyTip('dictate')}
        {...tipOnceMoved}
        disabled={settling}
        onClick={onStop}
      />
    </>
  )
}
