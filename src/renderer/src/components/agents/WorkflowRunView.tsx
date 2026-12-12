// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'
import { useStore } from '../../store'
import { overlayAbove } from '../../store/surface-ladder'
import type { SessionTask, WorkflowPlan } from '../../store/types'
import { useDismiss } from '../lib/overlay/useDismiss'
import { useConfirmKeys } from '../lib/overlay/useConfirmKeys'
import { runGate, type OpenGate } from '../../tasks/gate'
import { isTaskLive, taskElapsedMs } from '../../tasks/task-status'
import { formatStopwatch, tokensShort } from '../lib/format'
import { useNow } from '../lib/useNow'
import { Dot, FactGap, Facts } from '../lib/FactDot'
import { RunMark, runReading } from './WorkflowRunState'
import { PhaseAgents } from './PhaseAgents'
import { PhaseTimeline } from './PhaseTimeline'
import { loosePhaseAgents, phaseReading, phaseSpineFills, workflowModelReading } from '../../tasks/workflow-progress'
import { useT } from '../../i18n'
import { NODE, withNodes } from '../../i18n/rich'
import { Button } from '../controls'

function Vitals({
  task,
  live,
  waiting,
  launchFailed
}: {
  task: SessionTask | undefined
  live: boolean
  waiting: boolean
  launchFailed: boolean
}) {
  const t = useT()
  const supportedModels = useStore((s) => s.supportedModels)
  const now = useNow(live)
  const elapsed = task ? formatStopwatch(taskElapsedMs(task, now)) : undefined
  const tokens = tokensShort(task?.usage?.totalTokens)
  const model = workflowModelReading(task, supportedModels)
  const { st, word } = runReading(task, now, waiting, launchFailed)
  const wordClass = st === 'fail' || st === 'wait' ? `lw ${st}` : 'lw'
  return (
    <>
      <section className="strip">
        <div className="liveblk">
          <RunMark st={st} />
          <span className={wordClass}>{word}</span>
          {elapsed && (
            <span className="el">
              <Dot />
              <FactGap />
              {elapsed}
            </span>
          )}
        </div>
        {model && (
          <div className="metric">
            <span className="cap">{t('schedules.form.model')}</span>
            <span className="v">
              <Facts text={model} />
            </span>
          </div>
        )}
        <div className="metric">
          <span className="cap">{t('schedules.insights.tokens')}</span>
          <span className="v">{tokens}</span>
        </div>
      </section>
      <section className="strip-dock">
        <div className="sd-r1">
          <RunMark st={st} />
          <span className={wordClass}>{word}</span>
          {elapsed && (
            <span className="el">
              <Dot />
              <FactGap />
              {elapsed}
            </span>
          )}
        </div>
        <div className="sd-r2">
          {model && (
            <span className="sd-v">
              <Facts text={model} />
            </span>
          )}
          <span className="sd-v">{withNodes(t('schedules.bg.tokens', { n: NODE[0] }), <b>{tokens}</b>)}</span>
        </div>
      </section>
    </>
  )
}

function NeedsYouBanner({ gate, onReview }: { gate: OpenGate; onReview: () => void }) {
  const t = useT()
  return (
    <div className="needs-you" role="alert">
      <span className="glyph" aria-hidden="true" />
      <div className="ny-body">
        {gate.agentName ? withNodes(t('schedules.wf.waitingNamed', { agent: NODE[0] }), <b>{gate.agentName}</b>) : t('schedules.wf.waitingAnon')}
      </div>
      <button className="ny-act" onClick={onReview}>
        {t('schedules.wf.review')}
      </button>
    </div>
  )
}

function PlanProgress({ task, phases }: { task: SessionTask | undefined; phases: readonly string[] }) {
  const t = useT()
  const reading = phaseReading(task, phases)
  if (!reading) return null
  const fills = phaseSpineFills(task, phases)
  return (
    <div className="plan">
      <span className="pl">
        <span className="cap">{t('schedules.wf.plan')}</span> <b>{reading}</b>
      </span>
      {fills.length > 0 && (
        <span className="segbar" aria-hidden="true">
          {fills.map((f, i) => (
            <i key={i} className={f === 'done' ? 'done' : f === 'live' ? 'run' : ''} />
          ))}
        </span>
      )}
    </div>
  )
}

const stopYield = (): boolean => overlayAbove(useStore.getState(), 'agent')

function StopFoot({ name, onStop }: { name: string; onStop: () => void }) {
  const t = useT()
  const [confirming, setConfirming] = useState(false)
  const footRef = useRef<HTMLDivElement>(null)
  const stopRef = useRef<HTMLButtonElement>(null)
  const back = (): void => {
    setConfirming(false)
    stopRef.current?.focus({ preventScroll: true })
  }
  useDismiss(confirming, footRef, back, { yieldWhen: stopYield })
  useConfirmKeys(footRef, false)
  const question = t('schedules.wf.stopQuestion', { name })
  return (
    <div className={confirming ? 'foot confirming' : 'foot'} ref={footRef}>
      <button
        ref={stopRef}
        className="btn-stop"
        aria-label={t('schedules.wf.stopLabel')}
        aria-haspopup="dialog"
        aria-expanded={confirming}
        onClick={() => setConfirming((v) => !v)}
      >
        <span className="sq" aria-hidden="true" />
        {t('common.stop')}
      </button>
      {confirming && (
        <div className="stop-pop confirm" role="alertdialog" aria-label={question}>
          <div className="sc-q">
            <b>{question}</b>
          </div>
          <div className="sc-acts">
            <Button variant="default" className="sc-cancel" keys={{ key: 'Escape' }} autoFocus onClick={back}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              className="sc-go"
              data-tip={t('schedules.wf.stopTip')}
              onClick={() => {
                setConfirming(false)
                onStop()
              }}
            >
              {t('common.stop')}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export function WorkflowRunView({
  task,
  plan,
  name,
  launchError,
  onClose,
  onOpenAgent
}: {
  task: SessionTask | undefined
  plan: WorkflowPlan | undefined
  name: string
  launchError?: string | undefined
  onClose: () => void
  onOpenAgent: (index: number) => void
}) {
  const t = useT()
  const activeId = useStore((s) => s.activeId)
  const tasks = useStore((s) => (activeId ? s.tasks[activeId] : undefined))
  const items = useStore((s) => (activeId ? s.threads[activeId] : undefined))
  const stopTask = useStore((s) => s.stopTask)

  const live = isTaskLive(task)
  const now = useNow(live)
  const at = live ? now : task?.endTime
  const phases = plan?.phases ?? []
  const gate = live ? runGate(items, tasks, task) : undefined
  const brief = plan?.description
  const loose = loosePhaseAgents(task, phases.length)

  const stopRun = (): void => {
    if (task && activeId) void stopTask(activeId, task.taskId)
  }

  return (
    <>
      <Vitals task={task} live={live} waiting={gate !== undefined} launchFailed={launchError !== undefined} />

      {gate && <NeedsYouBanner gate={gate} onReview={onClose} />}

      {launchError && (
        <div className="task">
          <div className="cap">{t('schedules.run.didntStart')}</div>
          <p>{launchError}</p>
        </div>
      )}

      <PlanProgress task={task} phases={phases} />

      {brief && (
        <div className="task">
          <div className="cap">{t('schedules.wf.taskFromMain')}</div>
          <p>{brief}</p>
        </div>
      )}

      <PhaseTimeline task={task} phases={phases} at={at} onOpenAgent={onOpenAgent} />

      {loose.length > 0 && (
        <div className="agents-flat">
          <PhaseAgents
            agents={loose}
            workflowLive={live}
            completed={task?.status === 'completed'}
            at={at}
            onOpen={onOpenAgent}
          />
        </div>
      )}

      {live && <StopFoot name={name} onStop={stopRun} />}
    </>
  )
}
