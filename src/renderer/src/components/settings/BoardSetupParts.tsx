// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { MessageKey } from '@shared/i18n'
import { useStore } from '../../store'
import { useT } from '../../i18n'
import { Button, Field, Select } from '../controls'
import { Plus } from '../icons'
import { assertNever } from '../lib/assertNever'
import { ConfirmSheet } from '../sidebar/FamilySheets'
import type { BoardSetupPlan, BoardSetupProblem, BoardSetupTarget } from './board-setup-model'

export type BoardTargetAsk = Extract<BoardSetupPlan, { kind: 'needs_target' }>

const PROBLEM_KEY: Record<Exclude<BoardSetupProblem, 'last_one'>, MessageKey> = {
  blank_name: 'board-settings.problem.blankName',
  no_stage_lit: 'board-settings.problem.noStageLit'
}

export function useBoardSetupSave(projectId: string, lastOne: MessageKey) {
  const t = useT()
  const applyBoardCommand = useStore((s) => s.applyBoardCommand)
  const [error, setError] = useState<string | null>(null)
  const save = async (plan: BoardSetupPlan, ask?: (target: BoardTargetAsk) => void): Promise<void> => {
    switch (plan.kind) {
      case 'save': {
        setError(null)
        const result = await applyBoardCommand(projectId, plan.command)
        if (!result.ok) setError(result.refusal.message)
        return
      }
      case 'unchanged':
        setError(null)
        return
      case 'problem':
        setError(t(plan.problem === 'last_one' ? lastOne : PROBLEM_KEY[plan.problem]))
        return
      case 'needs_target':
        ask?.(plan)
        return
      default:
        assertNever(plan)
    }
  }
  return { error, save }
}

export function BoardSetupError({ error }: { error: string | null }) {
  return error ? <div className="bds-err">{error}</div> : null
}

export function BoardNameField({
  name,
  label,
  className,
  autoFocus,
  onCommit
}: {
  name: string
  label: string
  className: string
  autoFocus?: boolean | undefined
  onCommit: (text: string) => void
}) {
  const [text, setText] = useState(name)
  return (
    <Field
      className={className}
      value={text}
      aria-label={label}
      placeholder={label}
      autoFocus={autoFocus}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        if (!text.trim()) setText(name)
        onCommit(text)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        else if (e.key === 'Escape' && text !== name) {
          e.preventDefault()
          setText(name)
        }
      }}
    />
  )
}

export function BoardRemoveSheet({
  name,
  ask,
  onRemove,
  onClose
}: {
  name: string
  ask: BoardTargetAsk
  onRemove: (targetId: string) => void
  onClose: () => void
}) {
  const t = useT()
  const [target, setTarget] = useState(ask.targets[0]?.id ?? '')
  const head = t('board-settings.remove.head', { name })
  const option = (x: BoardSetupTarget) => ({ value: x.id, label: x.name })
  return (
    <ConfirmSheet
      label={head}
      head={head}
      className="bds-sheet"
      body={
        <span className="bds-move">
          {t('board-settings.remove.moveTo', { count: ask.count })}
          <Select value={target} options={ask.targets.map(option)} onChange={setTarget} ariaLabel={t('board-settings.remove.target')} />
        </span>
      }
      danger={{ label: t('board-settings.remove.ok'), run: () => onRemove(target) }}
      onClose={onClose}
    />
  )
}

export function BoardAddRow({
  fieldLabel,
  fieldClass,
  addLabel,
  onAdd
}: {
  fieldLabel: string
  fieldClass: string
  addLabel: string
  onAdd: (name: string) => void
}) {
  const [adding, setAdding] = useState(false)
  return (
    <>
      {adding && (
        <div className="bds-row">
          <BoardNameField
            name=""
            autoFocus
            className={fieldClass}
            label={fieldLabel}
            onCommit={(name) => {
              setAdding(false)
              if (name.trim()) onAdd(name)
            }}
          />
        </div>
      )}
      <Button variant="ghost" small className="bds-add" onClick={() => setAdding(true)}>
        <Plus />
        {addLabel}
      </Button>
    </>
  )
}
