// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createElement } from 'react'
import { boardMarkParts, type BoardMark } from './board-mark'

export function BoardStatusMark({ mark, live = false, tip }: { mark: BoardMark; live?: boolean | undefined; tip?: string | undefined }) {
  return (
    <svg className="bd-mark" viewBox="0 0 14 14" fill="none" aria-hidden="true" data-tip={tip}>
      {boardMarkParts(mark, live).map((part, i) => createElement(part.tag, { key: i, ...part.geo, style: part.paint }))}
    </svg>
  )
}
