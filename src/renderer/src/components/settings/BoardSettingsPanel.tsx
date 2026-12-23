// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { Project } from '@shared/protocol'
import { useStore } from '../../store'
import { useT } from '../../i18n'
import { Switch } from '../controls'
import { ConfirmSheet } from '../sidebar/FamilySheets'
import { TEST_IDS } from '../../testids'
import { SettingRow } from './controls'
import { BoardStageRows } from './BoardStageRows'
import { BoardTypeRows } from './BoardTypeRows'

export function BoardSettingsPanel({ project, active }: { project: Project; active: boolean }) {
  const t = useT()
  const board = useStore((s) => s.boards[project.id])
  const loadBoard = useStore((s) => s.loadBoard)
  const applyBoardCommand = useStore((s) => s.applyBoardCommand)
  const [askOff, setAskOff] = useState(false)

  useEffect(() => {
    if (active) void loadBoard(project.id)
  }, [active, project.id, loadBoard])

  if (!board) return null
  const turn = (on: boolean): void => void applyBoardCommand(project.id, { op: 'switch', on })

  return (
    <div className="bds" data-testid={TEST_IDS.boardSettings}>
      <div className="bds-blk">
        <SettingRow label={t('board-settings.board')}>
          <Switch on={board.on} ariaLabel={t('board-settings.board')} onChange={(on) => (on ? turn(true) : setAskOff(true))} />
        </SettingRow>
      </div>
      <BoardStageRows board={board} projectId={project.id} />
      <BoardTypeRows board={board} projectId={project.id} />
      {askOff && (
        <ConfirmSheet
          label={t('board-settings.off.head')}
          head={t('board-settings.off.head')}
          body={t('board-settings.off.body')}
          danger={{ label: t('board-settings.off.ok'), run: () => turn(false) }}
          onClose={() => setAskOff(false)}
        />
      )}
    </div>
  )
}
