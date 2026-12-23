// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEngine, EngineUnavailableReason, ModelId, StartProposal, StartSetup, ThinkingMode } from '@shared/protocol'
import { ENGINE_NAME, isExternalEngine } from '@shared/engines'
import { engineDefaults } from '@shared/options'
import { useShallow } from 'zustand/react/shallow'
import { useStore } from '../../../store'
import { appTierOf } from '../../composer/engine-models'
import { ENGINE_MARK } from '../../icons'
import { modelShortLabel } from '../../lib/model-label'
import { FactDot } from '../../lib/FactDot'
import { effortPillLabel, rungsFor } from '../../composer/effort-rungs'
import { weekdayClock } from '../../schedules/when-words'
import { modeWord } from './CardControls'
import { limitResetAt } from './start-setup'
import { useOwnProjectId } from './useOwnProjectId'
import type { MessageKey } from '@shared/i18n'
import { useT } from '../../../i18n'
import { richT } from '../../../i18n/rich'

export function useEngineDefaults(engine: AgentEngine): { model: ModelId; effort: ThinkingMode } {
  const ownProjectId = useOwnProjectId()
  const project = useStore((s) => s.projects.find((p) => p.id === ownProjectId)?.settings)
  const app = useStore(useShallow(appTierOf))
  const defaults = engineDefaults(engine, project, app)
  return { model: defaults.model, effort: defaults.thinking }
}

export function useModelName(setup: StartSetup): string {
  const models = useStore((s) => s.supportedModels)
  const defaults = useEngineDefaults(setup.engine)
  return modelShortLabel(setup.model ?? defaults.model, models)
}

export function StartFacts({ proposal, setup }: { proposal: StartProposal; setup: StartSetup }) {
  const t = useT()
  const defaults = useEngineDefaults(setup.engine)
  const Mark = ENGINE_MARK[setup.engine]
  const model = useModelName(setup)
  const effort = rungsFor(setup.engine).length > 0 ? ` ${effortPillLabel(setup.effort ?? defaults.effort, setup.engine).toLowerCase()}` : ''
  return (
    <div className="dc-facts" aria-label={t('thread.schedule.whatRuns')}>
      <span className="ic">
        <Mark className="em" />
        {ENGINE_NAME[setup.engine]}
      </span>
      <Dot />
      <span>{`${model}${effort}`}</span>
      <Dot />
      <FolderFact proposal={proposal} setup={setup} />
      <Dot />
      <span>{proposal.kind === 'review' ? t('thread.start.readOnlyLower') : modeWord(setup.engine, setup.mode)}</span>
    </div>
  )
}

function FolderFact({ proposal, setup }: { proposal: StartProposal; setup: StartSetup }) {
  const t = useT()
  if (setup.folder === 'here') return <span>{t('thread.start.thisFolderLower')}</span>
  if (!proposal.worktreeName) return <span>{t('thread.start.newWorktreeLower')}</span>
  return <span>{richT(t, 'thread.start.newWorktree', { name: <span className="mono">{proposal.worktreeName}</span> })}</span>
}

const Dot = () => (
  <span className="dt">
    <FactDot />
  </span>
)

export const WHY: Record<EngineUnavailableReason, MessageKey> = {
  'signed-out': 'thread.start.why.signedOut',
  missing: 'thread.start.why.missing',
  limit: 'thread.start.why.limit'
}
const FIX: Partial<Record<EngineUnavailableReason, MessageKey>> = {
  'signed-out': 'thread.start.fix.signIn',
  missing: 'thread.start.fix.setUp'
}

export function UnavailableLine({ proposal }: { proposal: StartProposal }) {
  const t = useT()
  const openSettings = useStore((s) => s.openSettings)
  const u = proposal.unavailable
  const resetAt = useStore((s) =>
    u?.reason === 'limit' ? limitResetAt(u.engine, s.planUsage, isExternalEngine(u.engine) ? s.engineLimits[u.engine] : undefined) : undefined
  )
  if (!u) return null
  const fix = FIX[u.reason]
  return (
    <div className="dc-note">
      {t(WHY[u.reason], { engine: ENGINE_NAME[u.engine] })}
      {resetAt !== undefined && ` ${t('thread.start.resets', { when: weekdayClock(resetAt) })}`}
      {fix && (
        <>
          {' '}
          <button type="button" className="dc-link" onClick={() => openSettings(u.engine)}>
            {t(fix, { engine: ENGINE_NAME[u.engine] })}
          </button>
        </>
      )}
    </div>
  )
}
