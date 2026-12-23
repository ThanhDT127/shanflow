// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ActionCard, SupportedModel } from '@shared/protocol'
import { CROSS_AGENT_TOOL } from '@shared/tool-kind'
import { agentEngine } from '../../../tasks/task-engine'
import { AgentEngineMark, AgentEngineWords } from '../../engines/AgentEngineMark'
import { useStore } from '../../../store'
import { modelShortLabel } from '../../lib/model-label'
import type { TaskKind } from '../../../tasks/task-kind'
import { taskEndState, type TaskEndState } from '../../../tasks/task-status'
import type { ActionItem } from '../units'
import type { SessionTask } from '../../../store'
import { fmtDuration } from '../../lib/format'
import { Eye, OkTick, ToolMark, XMark } from '../../icons'
import { FactDot, Facts } from '../../lib/FactDot'
import type { MessageKey } from '@shared/i18n'
import { getT, useT } from '../../../i18n'

export function BgTaskCard({
  item,
  kind,
  progress,
  task,
  onOpen
}: {
  item: ActionItem
  kind: TaskKind
  progress?: string | undefined
  task?: SessionTask | undefined
  onOpen: () => void
}) {
  const t = useT()
  const { card } = item
  const monitor = kind === 'monitor'
  const name = card.subtitle || t('thread.subAgent')
  const state = cardState(card, task)
  const running = state === 'running'
  const models = useStore((s) => s.supportedModels)
  const species = ranOn(card, task, models) ?? speciesLabel(kind, task, card)
  const engine = agentEngine(task, card.tool, card.agentType)
  return (
    <button type="button" className={`bgtask ${state}`} onClick={onOpen}>
      <span className="badge">{monitor ? <Eye /> : <ToolMark kind="task" />}</span>
      <span className="what">
        <span className="hdr">
          <b>
            {engine && <AgentEngineWords engine={engine} />}
            {name}
            {engine && <AgentEngineMark engine={engine} />}
          </b>
          <FactDot />
          <span className="eyb">{species}</span>
        </span>
        <span className="st">
          <span className={running ? 'verb crest' : 'verb'}>
            <Facts text={verbLine(state, monitor, progress, task)} />
          </span>
        </span>
      </span>
      {!running && (
        <span className="go">
          {state === 'done' && <OkTick />}
          {state === 'fail' && <XMark />}
          <span className="state">{STATE_WORD[state] && t(STATE_WORD[state])}</span>
        </span>
      )}
    </button>
  )
}

function ranOn(card: ActionCard, task: SessionTask | undefined, models: SupportedModel[]): string | undefined {
  if (card.tool !== CROSS_AGENT_TOOL || !task?.model) return undefined
  return modelShortLabel(task.model, models)
}

function speciesLabel(kind: TaskKind, task: SessionTask | undefined, card: ActionCard): string {
  const t = getT()
  switch (kind) {
    case 'monitor':
      return t('thread.bgCard.monitor')
    case 'command':
      return t('thread.bgCard.command')
    case 'remote':
      return t('thread.bgCard.remote')
    case 'workflow':
      return t('thread.bgCard.workflow')
    default:
      return t((task ? task.isBackgrounded : card.background) ? 'thread.bgCard.task' : 'thread.bgCard.subAgent')
  }
}

type CardState = 'running' | 'done' | 'fail' | 'stopped'

const STATE_WORD: Record<CardState, MessageKey | ''> = {
  running: '',
  done: 'thread.bgCard.done',
  fail: 'thread.bgCard.error',
  stopped: 'thread.bgCard.stopped'
}

const END_STATE: Record<TaskEndState, CardState> = { live: 'running', done: 'done', failed: 'fail', stopped: 'stopped' }

function cardState({ status, resultLabel }: ActionCard, task: SessionTask | undefined): CardState {
  if (task) return END_STATE[taskEndState(task)]
  if (status === 'error') return resultLabel === 'interrupted' ? 'stopped' : 'fail'
  return status === 'running' ? 'running' : 'done'
}

function verbLine(
  state: CardState,
  monitor: boolean,
  progress: string | undefined,
  task: SessionTask | undefined
): string {
  if (state === 'running') return progress ?? idleLine(monitor, task)
  const t = getT()
  if (state === 'fail') return task?.summary || task?.error || t('thread.bgCard.failLine')
  if (state === 'stopped') return t('thread.notice.stopped')
  const dur = taskDuration(task)
  if (task?.summary) return dur ? `${task.summary} · ${dur}` : task.summary
  return t(monitor ? 'thread.bgCard.watchEnded' : 'thread.bgCard.doneLine')
}

function idleLine(monitor: boolean, task: SessionTask | undefined): string {
  if (monitor) return getT()('thread.bgCard.watching')
  return task?.isBackgrounded ? '' : getT()('thread.action.working')
}

function taskDuration(task: SessionTask | undefined): string | null {
  const wall =
    task?.endTime !== undefined && task.startedAt !== undefined
      ? task.endTime - task.startedAt - (task.totalPausedMs ?? 0)
      : undefined
  const ms = task?.usage?.durationMs ?? wall
  if (!ms || ms < 1000) return null
  return fmtDuration(Math.round(ms / 1000))
}
