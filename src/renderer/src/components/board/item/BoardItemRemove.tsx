// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { IconButton } from '../../controls'
import { BoardHeadGlyph } from '../BoardGlyphs'
import { useBoardHost } from '../board-host'

const crosses = (page: Element): HTMLElement[] => [...page.querySelectorAll<HTMLElement>('.bdi-rm')]

export function focusItemPage(page: HTMLElement): void {
  page.tabIndex = -1
  page.focus()
}

function focusNear(page: HTMLElement, at: number): void {
  if (document.activeElement !== document.body) return
  const left = crosses(page)
  const next = left[at] ?? left[at - 1]
  if (next) next.focus()
  else focusItemPage(page)
}

export interface BoardItemRemoveProps {
  itemNumber: number
  outputs: number[]
  label: string
}

export function BoardItemRemove({ itemNumber, outputs, label }: BoardItemRemoveProps) {
  const s = useBoardHost().store.getState
  const remove = (cross: HTMLElement): void => {
    const page = cross.closest<HTMLElement>('.bdi')!
    const at = crosses(page).indexOf(cross)
    void s()
      .actOnBoard({ op: 'remove_output', itemNumber, outputs })
      .then(() => setTimeout(() => focusNear(page, at), 0))
  }
  return (
    <IconButton
      variant="ghost"
      small
      className="bdi-rm"
      label={label}
      onClick={(e) => e.detail < 2 && remove(e.currentTarget)}
      onKeyDown={(e) => e.repeat && e.preventDefault()}
    >
      <BoardHeadGlyph kind="x" />
    </IconButton>
  )
}
