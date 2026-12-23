// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { TerminalInfo } from '@shared/protocol'
import { RenameableName } from '../../lib/RenameableName'
import { RowTrash } from '../../lib/RowTrash'
import { NameState, RowState, type RowMark } from './RowState'
import type { ShellState } from './shellState'
import { exitLabel } from './termHosts'
import { WorktreeTag } from './WorktreeTag'
import { useT } from '../../../i18n'

export function TermRow({
  info,
  state,
  selected,
  onOpen,
  onRename,
  onRemove,
  by
}: {
  info: TerminalInfo
  state: ShellState
  selected: boolean
  onOpen: () => void
  onRename: (name: string) => void
  onRemove?: (() => void) | undefined
  by?: string | undefined
}): React.JSX.Element {
  const t = useT()
  const code = info.exit?.code ?? null
  const mark = shellMark(state, code)
  return (
    <div
      className={`term-row ${state}${selected ? ' sel' : ''}`}
      role="button"
      tabIndex={0}
      aria-current={selected || undefined}
      data-tip={state === 'exited' ? exitLabel(code) : undefined}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onOpen()
      }}
    >
      <RowState mark={mark} />
      <RenameableName
        name={info.name}
        editTitle={t('files.terminal.rename')}
        onCommit={onRename}
        after={<WorktreeTag name={info.worktree} bare={info.worktree === info.name} />}
        tail={onRemove && <RowTrash title={state === 'exited' ? t('common.remove') : t('files.terminal.kill.tip')} onRemove={onRemove} />}
      />
      <span className="rt">
        {info.openedByAgent && by && <span className="t-by">{t('files.terminal.by', { engine: by })}</span>}
        {state === 'exited' && (
          <span className="tstate">{code == null ? t('files.terminal.exited') : t('files.terminal.exit', { code: String(code) })}</span>
        )}
      </span>
      <NameState mark={mark} />
    </div>
  )
}

function shellMark(state: ShellState, code: number | null): RowMark {
  if (state === 'running') return 'run'
  if (state === 'idle') return 'idle'
  return code ? 'fail' : 'ok'
}
