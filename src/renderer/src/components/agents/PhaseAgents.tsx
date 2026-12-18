// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { WorkflowAgentProgress } from '@shared/protocol'
import { ENGINE_NAME } from '@shared/engines'
import { agentFigures, STATUS_WORD, workflowAgentRowStatus, type AgentRowStatus } from '../../tasks/workflow-progress'
import { EqBars } from './bgGlyphs'
import { FactDot } from '../lib/FactDot'
import { AgentEngineMark, AgentEngineWords } from '../engines/AgentEngineMark'
import { getT, useT } from '../../i18n'

export const CheckGlyph = () => (
  <svg viewBox="0 0 24 24">
    <path d="M5 13l4 4L19 7" />
  </svg>
)
export const FailGlyph = () => (
  <svg viewBox="0 0 24 24">
    <path d="M12 3.2 22 20.5H2z" />
    <path className="bang" d="M12 9.6v4.6M12 17.3v.01" />
  </svg>
)
export const RingGlyph = () => (
  <svg viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="8" />
  </svg>
)
const SkipGlyph = () => (
  <svg viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="8" />
    <path d="M6.4 17.6 17.6 6.4" />
  </svg>
)

const ROW_CLASS: Partial<Record<AgentRowStatus, string>> = {
  queue: 'queued',
  fail: 'failed',
  skip: 'skipped',
  stop: 'stopped'
}

export function StatusMark({ st }: { st: AgentRowStatus }) {
  switch (st) {
    case 'run':
      return <EqBars />
    case 'done':
      return <CheckGlyph />
    case 'fail':
      return <FailGlyph />
    case 'skip':
      return <SkipGlyph />
    case 'stop':
      return <span className="sq" />
    case 'queue':
      return <RingGlyph />
  }
}

export const earlierRun = (): string => getT()('schedules.wf.earlierRun')

function AgentRow({
  agent,
  workflowLive,
  completed,
  at,
  onOpen
}: {
  agent: WorkflowAgentProgress
  workflowLive: boolean
  completed: boolean | undefined
  at: number | undefined
  onOpen: (index: number) => void
}) {
  const t = useT()
  const st = workflowAgentRowStatus(agent, workflowLive, completed)
  const word = STATUS_WORD[st]
  const { tokens, tools, time } = agentFigures(agent, st, at)
  const lineTail = [
    tokens,
    tools !== undefined ? t('schedules.wf.tools', { count: tools }) : undefined,
    time,
    agent.cached ? earlierRun() : undefined
  ].filter((p): p is string => p !== undefined)
  const why = st === 'fail' ? agent.error : undefined
  const rowClass = ROW_CLASS[st]
  const cells = (
    <>
      <span className="ag-name">
        <span className={`mk st-${st}`} aria-hidden="true">
          <StatusMark st={st} />
        </span>
        <span className="lbl">
          {agent.engine && <AgentEngineWords engine={agent.engine} />}
          {agent.label}
        </span>
        {agent.engine && <AgentEngineMark engine={agent.engine} />}
      </span>
      <span className={`ag-st st-${st}`}>{word}</span>
      <span className="ag-num">{tokens ?? '—'}</span>
      <span className="ag-num">{tools ?? '—'}</span>
      <span className="ag-num">{time ?? '—'}</span>
      <span className="ag-line">
        <span className="w">{word}</span>
        {lineTail.map((p, i) => (
          <span key={i}>
            <FactDot />
            {p}
          </span>
        ))}
      </span>
      {why && (
        <span className="ag-why" data-tip={why}>
          {why.split('\n')[0]}
        </span>
      )}
    </>
  )
  const className = rowClass ? `ag-r ${rowClass}` : 'ag-r'
  if (agent.agentId === undefined) return <div className={className}>{cells}</div>
  const status = word.toLowerCase()
  const name = agent.engine ? `${t('thread.subAgentOn', { engine: ENGINE_NAME[agent.engine] })} ${agent.label}` : agent.label
  const label = why ? t('schedules.wf.rowLabelWhy', { label: name, status, why: why.split('\n')[0] ?? '' }) : t('schedules.wf.rowLabel', { label: name, status })
  return (
    <button type="button" className={className} aria-label={label} onClick={() => onOpen(agent.index)}>
      {cells}
    </button>
  )
}

export function PhaseAgents({
  agents,
  workflowLive,
  completed,
  at,
  onOpen
}: {
  agents: readonly WorkflowAgentProgress[]
  workflowLive: boolean
  completed?: boolean
  at: number | undefined
  onOpen: (index: number) => void
}) {
  const t = useT()
  return (
    <div className="agents">
      <div className="ag-h">
        <span>{t('schedules.wf.col.agent')}</span>
        <span>{t('schedules.wf.col.status')}</span>
        <span>{t('schedules.insights.tokens')}</span>
        <span>{t('schedules.wf.col.tools')}</span>
        <span>{t('schedules.wf.col.time')}</span>
      </div>
      {agents.map((a) => (
        <AgentRow
          key={a.index}
          agent={a}
          workflowLive={workflowLive}
          completed={completed}
          at={at}
          onOpen={onOpen}
        />
      ))}
    </div>
  )
}
