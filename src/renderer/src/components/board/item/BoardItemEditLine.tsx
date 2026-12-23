// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment, useState } from 'react'
import type { BoardItemText } from '@shared/protocol'
import { boardEditKind } from '@shared/board/board-read'
import { useT } from '../../../i18n'
import { ChevronRight } from '../../icons'
import { BoardLongText } from '../BoardLongText'

const FIELDS = ['title', 'description'] as const

export function BoardItemEditLine({ who, was }: { who: string; was: Partial<BoardItemText> }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const kind = boardEditKind(was)
  const said = `${who} · ${t(`board-item.history.changed.${kind}`)}`
  const old = FIELDS.flatMap((field) => (was[field] ? [{ field, text: was[field] }] : []))
  if (!old.length) return <span>{said}</span>
  const lastWord = said.lastIndexOf(' ') + 1
  return (
    <div>
      <button className="bdi-edit" aria-expanded={open} onClick={() => setOpen(!open)}>
        {said.slice(0, lastWord)}
        <span>
          {said.slice(lastWord)}
          <ChevronRight />
        </span>
      </button>
      {open && (
        <blockquote className="bdi-quote bdi-was">
          {old.map(({ field, text }) => (
            <Fragment key={field}>
              <div className="bdi-s">{t(kind === 'both' ? `board-item.history.before.${field}` : 'board-item.history.before')}</div>
              <BoardLongText text={text} />
            </Fragment>
          ))}
        </blockquote>
      )}
    </div>
  )
}
