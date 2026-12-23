// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState, type ReactNode } from 'react'
import { useT } from '../../../i18n'
import { ChevronRight } from '../../icons'

export function BoardItemFold({ open, onClick, children }: { open?: boolean | undefined; onClick: () => void; children: ReactNode }) {
  return (
    <button className="bdi-disc" aria-expanded={open} onClick={onClick}>
      {children}
      <ChevronRight />
    </button>
  )
}

export function useFirst<T>(rows: readonly T[], first: number, upTo = first): [readonly T[], ReactNode] {
  const t = useT()
  const [all, setAll] = useState(false)
  if (all || rows.length <= upTo) return [rows, null]
  return [
    rows.slice(0, first),
    <div className="bdi-all">
      <BoardItemFold onClick={() => setAll(true)}>{t('board-item.showAll', { count: rows.length })}</BoardItemFold>
    </div>
  ]
}
