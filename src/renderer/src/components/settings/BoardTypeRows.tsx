// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { Board } from '@shared/protocol'
import { useT } from '../../i18n'
import { MoreMenu } from './ext/ExtItem'
import { planBoardTypeEdit, type BoardTypeEdit } from './board-setup-model'
import { BoardAddRow, BoardNameField, BoardRemoveSheet, BoardSetupError, useBoardSetupSave, type BoardTargetAsk } from './BoardSetupParts'

export function BoardTypeRows({ board, projectId }: { board: Board; projectId: string }) {
  const t = useT()
  const { error, save } = useBoardSetupSave(projectId, 'board-settings.problem.lastType')
  const [removing, setRemoving] = useState<{ index: number; ask: BoardTargetAsk } | null>(null)
  const edit = (e: BoardTypeEdit, ask?: (a: BoardTargetAsk) => void): void => void save(planBoardTypeEdit(board, e), ask)

  return (
    <>
      <div className="bds-h lbl">{t('board-settings.types')}</div>
      <div className="bds-blk">
        {board.types.map((type, i) => (
          <div key={type.id} className="bds-row" data-find={type.name}>
            <BoardNameField
              key={type.name}
              name={type.name}
              className="bds-tname"
              label={t('board-settings.typeName')}
              onCommit={(name) => edit({ kind: 'rename', index: i, name })}
            />
            <div className="bds-chips">
              {board.stages.map((stage) => (
                <button
                  key={stage.id}
                  type="button"
                  className="bds-chip"
                  aria-pressed={type.stageIds.includes(stage.id)}
                  onClick={() => edit({ kind: 'toggle_stage', index: i, stageId: stage.id })}
                >
                  {stage.name}
                </button>
              ))}
            </div>
            <span className="bds-sp" />
            <MoreMenu
              entries={[
                {
                  label: t('board-settings.remove'),
                  danger: true,
                  run: () => edit({ kind: 'remove', index: i }, (ask) => setRemoving({ index: i, ask }))
                }
              ]}
            />
          </div>
        ))}
        <BoardAddRow
          fieldLabel={t('board-settings.typeName')}
          fieldClass="bds-tname"
          addLabel={t('board-settings.addType')}
          onAdd={(name) => edit({ kind: 'add', name })}
        />
      </div>
      <BoardSetupError error={error} />
      {removing && (
        <BoardRemoveSheet
          name={board.types[removing.index]?.name ?? ''}
          ask={removing.ask}
          onRemove={(target) => edit({ kind: 'remove', index: removing.index, moveItemsTo: target })}
          onClose={() => setRemoving(null)}
        />
      )}
    </>
  )
}
