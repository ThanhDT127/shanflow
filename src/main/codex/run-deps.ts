// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { UsageTotals } from './codex-turn-usage'
import type { CommandLedger } from './command-ledger'
import type { CommandReaper } from './command-reaper'
import type { RunFeatures } from './features'
import type { ItemIndex } from './item-index'
import type { KnownChildren } from './known-children'
import type { TurnWorkStore } from './m3-seams'
import type { RunRegistry } from './run-registry'
import type { CodexServerHandle } from './server/supervisor'
import type { CodexSessionTitles } from './session-title'
import type { OpenerDeps } from './thread-open'
import type { ThreadRouter } from './thread-router'

export interface CodexRunDeps extends OpenerDeps {
  disposing(): boolean
  router: ThreadRouter
  ledger: CommandLedger
  reaper: CommandReaper
  items: ItemIndex
  children: KnownChildren
  features: RunFeatures
  turnWork?: TurnWorkStore | undefined
  usageTotals?: UsageTotals | undefined
  titles?: Pick<CodexSessionTitles, 'title' | 'name'> | undefined
  registry: Pick<RunRegistry, 'agents' | 'register' | 'report' | 'trackStop'>
  current?(): CodexServerHandle | undefined
}
