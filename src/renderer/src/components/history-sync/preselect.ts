// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { HISTORY_RECENT_MS, type HistoryCandidate } from '@shared/protocol'

export const preselected = (candidates: readonly HistoryCandidate[], now: number): Set<string> =>
  new Set(candidates.filter((c) => c.exists && now - c.lastActiveAt <= HISTORY_RECENT_MS).map((c) => c.path))
