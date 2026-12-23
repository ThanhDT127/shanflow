// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEvent } from '@shared/protocol'
import type { StartTurnParams } from '../ports'
import { CodexChangePoints } from './change-points'
import { CommandOutputs } from './command-output'
import type { RequestsPort, SteerPort, SubAgentsPort } from './features'
import type { TurnUsageMeterPort } from './m3-seams'
import { LiveNormalizer } from './normalize'
import { guarded, requestsHost, steerHost, stopHost, subAgentsHost, type RunCore } from './run-hosts'
import { runStartKind, startRun } from './run-start'
import { StopController } from './stop'
import { ThreadOpener } from './thread-open'
import type { CodexRunDeps } from './run-deps'
import type { TurnAgents } from './turn-agents'
import { TurnFrames, type TurnFramesHost } from './turn-frames'
import { TurnOutcomes } from './codex-turn-outcomes'
import type { StartHost } from './turn-request'
import { TurnUsageMeter } from './codex-turn-usage'

export interface RunParts {
  readonly requests: RequestsPort
  readonly steer: SteerPort
  readonly subAgents: SubAgentsPort
  readonly normalizer: LiveNormalizer
  readonly frames: TurnFrames
  readonly outcomes: TurnOutcomes
  readonly opener: ThreadOpener
  readonly stopper: StopController
  readonly meter: TurnUsageMeterPort
  keepChanges(): void
  start(host: StartHost): Promise<string | undefined | null>
}

export type RunHooks = Pick<TurnFramesHost, 'onTurnEnd'> & { agents: Pick<TurnAgents, 'reported' | 'ended'> }

export function buildRunParts(deps: CodexRunDeps, params: StartTurnParams, core: RunCore, hooks: RunHooks): RunParts {
  const { sessionId, cwd, status } = params
  const { turnId } = core
  const requests = deps.features.requests(requestsHost(core))
  const steer = deps.features.steer(steerHost(core))
  const subAgents = deps.features.subAgents(
    subAgentsHost(core, {
      stopSubtree: (threads, turns) => {
        requests.cancelThreads(threads)
        return stopper.stopSubtree(threads, turns)
      },
      reported: (report) => hooks.agents.reported(report)
    })
  )
  const learnWindow = (slug: string, window: number): void => deps.catalog.learnWindow(slug, window)
  const meter = new TurnUsageMeter({ sessionId, turnId }, { sentModel: () => opener.sentModel(), work: deps.turnWork, totals: deps.usageTotals, learnWindow })
  const outputs = new CommandOutputs(sessionId)
  const initiator = runStartKind(params.prompt) === 'compact' ? ('manual' as const) : undefined
  const ownMessage = (): void => params.onOwnMessage?.()
  const normalizer = new LiveNormalizer({ sessionId, turnId, cwd, fold: (id) => steer.folded(id), usage: meter, outputs, initiator, ownMessage })
  const shared = { normalizer, emit: (e: AgentEvent): void => core.emit(e) }
  const frames = new TurnFrames({
    ...shared,
    ledger: deps.ledger,
    subAgents,
    ownFrame: (n) => changes.observe(n),
    adoptChild: (parent, child) => deps.router.adoptChild(parent, child),
    childTurnStarted: (turn) => stopper.childTurnStarted(turn),
    onTurnEnd: (turn) => hooks.onTurnEnd(turn),
    seedUsage: (usage, threadId) => meter.seed(usage, threadId).forEach((e) => core.emit(e)),
    agentsEnded: () => hooks.agents.ended()
  })
  const outcomes = new TurnOutcomes({
    ...shared,
    sessionId,
    turnId,
    status,
    account: deps.account,
    onInterruptedPartial: (itemId, text) => params.onInterruptedPartial?.(itemId, text)
  })
  const opener = new ThreadOpener(deps, params)
  const stopper = new StopController(stopHost(core, subAgents))
  const changes = new CodexChangePoints(cwd, params.prompt)
  const start = (host: StartHost): ReturnType<RunParts['start']> =>
    startRun({ params, opener, outcomes, activeTurns: deps.activeTurns, emit: (e) => core.emit(e) }, host)
  const keepChanges = (): void => {
    const point = changes.take(outcomes.anchor)
    if (point && !core.flags().silent) guarded(sessionId, 'onChangePoint', () => params.onChangePoint?.(point))
  }
  return { requests, steer, subAgents, normalizer, frames, outcomes, opener, stopper, meter, keepChanges, start }
}
