// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardStageRecord } from '@shared/protocol'
import { useT } from '../../../i18n'
import { BoardProse } from '../BoardProse'
import { boardNoteText } from './board-item-outputs'
import { BoardItemRemove } from './BoardItemRemove'

export interface BoardItemNotesProps {
  itemNumber: number
  record: BoardStageRecord
  stageName: string
}

export function BoardItemNotes({ itemNumber, record, stageName }: BoardItemNotesProps) {
  const t = useT()
  return record.outputs.map(
    (note) =>
      note.kind === 'text' && (
        <div key={note.n} className="bdi-nt">
          <BoardProse text={boardNoteText(note.text, stageName)} />
          <BoardItemRemove itemNumber={itemNumber} outputs={[note.n]} label={t('board-item.note.remove')} />
        </div>
      )
  )
}
