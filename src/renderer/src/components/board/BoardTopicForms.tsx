// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useId, useState } from 'react'
import type { Board, BoardTopic } from '@shared/protocol'
import { boardTopicById, sameName } from '@shared/board/board-read'
import { BOARD_LIMITS } from '@shared/board/board-limits'
import type { BoardForm, BoardFormAt } from '../../store/slices/board-surface'
import { useT } from '../../i18n'
import { Field } from '../controls'
import { ConfirmSheet } from '../sidebar/ConfirmSheet'
import { BoardSmallForm, useBoardFormAct, useCloseBoardForm } from './BoardSmallForm'

function EditTopicForm({ board, topic, at }: { board: Board; topic: BoardTopic; at: BoardFormAt }) {
  const t = useT()
  const act = useBoardFormAct()
  const takenId = useId()
  const [name, setName] = useState(topic.name)
  const [description, setDescription] = useState(topic.description)
  const taken = board.topics.some((other) => other.id !== topic.id && sameName(other.name, name))
  return (
    <BoardSmallForm
      at={at}
      head={t('board.topicForm.head')}
      submit={t('board.form.save')}
      ready={!!name.trim() && !!description.trim() && !taken}
      onSubmit={() => act({ op: 'edit_topic', topicId: topic.id, name, description })}
    >
      <label>
        {t('board.topicForm.name')}
        <Field autoFocus maxLength={BOARD_LIMITS.topicNameChars} aria-invalid={taken} aria-describedby={taken ? takenId : undefined} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      {taken && (
        <div id={takenId} className="bad" role="alert">
          {t('board.topicForm.taken')}
        </div>
      )}
      <label>
        {t('board.topicForm.description')}
        <textarea className="field" rows={6} maxLength={BOARD_LIMITS.topicDescriptionChars} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
    </BoardSmallForm>
  )
}

export function BoardTopicForm({ board, form }: { board: Board; form: Extract<BoardForm, { topicId: string }> }) {
  const t = useT()
  const act = useBoardFormAct()
  const close = useCloseBoardForm()
  const topic = boardTopicById(board, form.topicId)
  if (!topic) return null
  if (form.kind === 'edit_topic') return <EditTopicForm board={board} topic={topic} at={form.at} />
  const head = t('board.topicSheet.head', { name: topic.name })
  return (
    <ConfirmSheet
      label={head}
      head={head}
      body={t(board.items.some((i) => i.topicId === topic.id) ? 'board.topicSheet.body' : 'board.topicSheet.empty')}
      danger={{ label: t('board.topicSheet.ok'), run: () => act({ op: 'delete_topic', topicId: topic.id }) }}
      onClose={close}
    />
  )
}
