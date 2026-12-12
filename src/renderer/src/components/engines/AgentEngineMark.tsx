// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEngine } from '@shared/protocol'
import { ENGINE_NAME } from '@shared/engines'
import { ENGINE_MARK } from '../icons'
import { useT } from '../../i18n'

export function AgentEngineMark({ engine }: { engine: AgentEngine }) {
  const Mark = ENGINE_MARK[engine]
  return <Mark className="sa-eng" aria-hidden="true" />
}

export function AgentEngineWords({ engine, bare }: { engine: AgentEngine; bare?: true }) {
  const t = useT()
  return <span className="vh">{bare ? ENGINE_NAME[engine] : t('thread.subAgentOn', { engine: ENGINE_NAME[engine] })} </span>
}
