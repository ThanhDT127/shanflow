// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'
import type { Board, BoardActor, BoardStage, Session } from '@shared/protocol'
import { BOARD_USER } from '@shared/board/board-defaults'
import { useStore } from '../../store'
import { useT } from '../../i18n'
import { IconButton, Picker, Switch } from '../controls'
import { ENGINE_MARK, Grip } from '../icons'
import { sessionEngine } from '@shared/engines'
import { MoreMenu } from './ext/ExtItem'
import { planBoardStageEdit, type BoardStageEdit } from './board-setup-model'
import { BoardAddRow, BoardNameField, BoardRemoveSheet, BoardSetupError, useBoardSetupSave, type BoardTargetAsk } from './BoardSetupParts'

const YOU = 'you'

const reviewerValue = (actor: BoardActor): string => (actor.kind === 'user' ? YOU : actor.sessionId)

function reviewerOptions(stage: BoardStage, sessions: readonly Session[], you: string) {
  const options = [{ value: YOU, label: you }, ...sessions.map((s) => ({ value: s.id, label: s.title }))]
  const r = stage.reviewer
  return r.kind === 'session' && !sessions.some((s) => s.id === r.sessionId) ? [...options, { value: r.sessionId, label: r.name }] : options
}

function ReviewerMark({ reviewer, sessions }: { reviewer: BoardActor; sessions: readonly Session[] }) {
  if (reviewer.kind !== 'session') return null
  const session = sessions.find((s) => s.id === reviewer.sessionId)
  const Mark = ENGINE_MARK[session ? sessionEngine(session) : 'claude']
  return <Mark className="bd-eng" />
}

function reviewerActor(value: string, sessions: readonly Session[]): BoardActor {
  const session = sessions.find((s) => s.id === value)
  return session ? { kind: 'session', sessionId: session.id, name: session.title } : BOARD_USER
}

export function BoardStageRows({ board, projectId }: { board: Board; projectId: string }) {
  const t = useT()
  const allSessions = useStore((s) => s.sessions)
  const sessions = allSessions.filter((s) => s.projectId === projectId)
  const { error, save } = useBoardSetupSave(projectId, 'board-settings.problem.lastStage')
  const [removing, setRemoving] = useState<{ index: number; ask: BoardTargetAsk } | null>(null)
  const dragFrom = useRef<number | null>(null)
  const edit = (e: BoardStageEdit, ask?: (a: BoardTargetAsk) => void): void => void save(planBoardStageEdit(board, e), ask)
  const move = (from: number, to: number): void => {
    if (to >= 0 && to < board.stages.length && to !== from) edit({ kind: 'move', from, to })
  }

  return (
    <>
      <div className="bds-h lbl">{t('board-settings.stages')}</div>
      <div className="bds-blk">
        {board.stages.map((stage, i) => (
          <div
            key={stage.id}
            className="bds-row"
            data-find={`${stage.name} ${t('board-settings.review')} ${t('board-settings.reviewer')}`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => dragFrom.current !== null && move(dragFrom.current, i)}
          >
            <IconButton
              variant="ghost"
              small
              className="bds-grip"
              label={t('board-settings.grip')}
              draggable
              onDragStart={() => (dragFrom.current = i)}
              onDragEnd={() => (dragFrom.current = null)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
                e.preventDefault()
                move(i, e.key === 'ArrowUp' ? i - 1 : i + 1)
              }}
            >
              <Grip />
            </IconButton>
            <BoardNameField
              key={stage.name}
              name={stage.name}
              className="bds-name"
              label={t('board-settings.stageName')}
              onCommit={(name) => edit({ kind: 'rename', index: i, name })}
            />
            <span className="bds-sp" />
            <span className="bds-lb">{t('board-settings.review')}</span>
            <Switch
              on={stage.review}
              ariaLabel={t('board-settings.reviewFor', { stage: stage.name })}
              onChange={(review) => edit({ kind: 'review', index: i, review })}
            />
            <span className="bds-who">
              {stage.review && (
                <Picker
                  value={reviewerValue(stage.reviewer)}
                  options={reviewerOptions(stage, sessions, t('board-settings.you'))}
                  icon={<ReviewerMark reviewer={stage.reviewer} sessions={sessions} />}
                  ariaLabel={t('board-settings.reviewer')}
                  tip={t('board-settings.reviewer')}
                  onChange={(v) => edit({ kind: 'reviewer', index: i, reviewer: reviewerActor(v, sessions) })}
                />
              )}
            </span>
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
          fieldLabel={t('board-settings.stageName')}
          fieldClass="bds-name"
          addLabel={t('board-settings.addStage')}
          onAdd={(name) => edit({ kind: 'add', name })}
        />
      </div>
      <BoardSetupError error={error} />
      {removing && (
        <BoardRemoveSheet
          name={board.stages[removing.index]?.name ?? ''}
          ask={removing.ask}
          onRemove={(target) => edit({ kind: 'remove', index: removing.index, moveItemsTo: target })}
          onClose={() => setRemoving(null)}
        />
      )}
    </>
  )
}
