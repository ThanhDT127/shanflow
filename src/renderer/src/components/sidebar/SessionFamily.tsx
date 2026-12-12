// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { memo } from 'react'
import type { Session } from '@shared/protocol'
import { sessionEngine } from '@shared/codex'
import type { RowNest } from './FamilyMarks'
import { SessionRow, type Reorder, type RowDnd } from './SessionRow'

const NO_REORDER: Reorder = {
  manual: false,
  dropClass: '',
  onDragStart: () => {},
  onDragOver: () => {},
  onDrop: () => {},
  onDragEnd: () => {}
}

interface FamilyProps {
  session: Session
  kids: readonly Session[]
  dnd: RowDnd
  dropClass: Reorder['dropClass']
  level: number
  mixed: boolean
  activeId: string | null
  folded: boolean
}

const sameKids = (a: readonly Session[], b: readonly Session[]): boolean =>
  a.length === b.length && a.every((k, i) => k === b[i])

const sameFamily = (a: FamilyProps, b: FamilyProps): boolean =>
  a.session === b.session &&
  a.dnd === b.dnd &&
  a.dropClass === b.dropClass &&
  a.level === b.level &&
  a.mixed === b.mixed &&
  a.activeId === b.activeId &&
  a.folded === b.folded &&
  sameKids(a.kids, b.kids)

export const SessionFamily = memo(function SessionFamily({ session, kids, dnd, dropClass, level, mixed, activeId, folded }: FamilyProps) {
  const engineOf = (s: Session) => (mixed ? sessionEngine(s) : undefined)
  const parent: RowNest | undefined = kids.length > 0 ? { role: 'parent', kids, folded } : undefined
  const reorder: Reorder = {
    manual: dnd.manual,
    dropClass,
    onDragStart: () => dnd.start(session),
    onDragOver: (e) => dnd.over(e, session),
    onDrop: (e) => dnd.drop(e, session),
    onDragEnd: dnd.end
  }

  return (
    <>
      <SessionRow session={session} active={activeId === session.id} reorder={reorder} engine={engineOf(session)} nest={parent} level={level} />
      {parent &&
        !folded &&
        kids.map((kid, i) => (
          <SessionRow
            key={kid.id}
            session={kid}
            active={activeId === kid.id}
            reorder={NO_REORDER}
            engine={engineOf(kid)}
            nest={{ role: 'child', parent: session, last: i === kids.length - 1 }}
            level={level + 1}
          />
        ))}
    </>
  )
}, sameFamily)
