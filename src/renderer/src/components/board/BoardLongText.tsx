// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'
import { useT } from '../../i18n'
import { useClampOverflow } from '../lib/useClampOverflow'
import { BoardProse } from './BoardProse'

export function BoardLongText({ text }: { text: string }) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const long = useClampOverflow(ref, text)
  const [open, setOpen] = useState(false)
  return (
    <div className="bdi-desc">
      <BoardProse ref={ref} text={text} className={open ? undefined : 'clamped'} />
      {long && (
        <button className="bdi-fold" aria-expanded={open} onClick={() => setOpen(!open)}>
          {t(open ? 'board-item.desc.less' : 'board-item.desc.more')}
        </button>
      )}
    </div>
  )
}
