import { describe, expect, it } from 'vitest'
import { HISTORY_RECENT_MS, type HistoryCandidate } from '@shared/protocol'
import { preselected } from '../../../src/renderer/src/components/history-sync/preselect'

const now = Date.UTC(2026, 11, 16)
const c = (path: string, over: Partial<HistoryCandidate>): HistoryCandidate => ({
  path,
  name: path,
  engines: ['claude'],
  sessionCount: 1,
  lastActiveAt: now,
  exists: true,
  alreadyAdded: false,
  ...over
})

describe('preselected', () => {
  it('picks folders that exist and were used in the last 90 days', () => {
    const picked = preselected(
      [
        c('/recent', {}),
        c('/edge', { lastActiveAt: now - HISTORY_RECENT_MS }),
        c('/old', { lastActiveAt: now - HISTORY_RECENT_MS - 1 }),
        c('/gone', { exists: false })
      ],
      now
    )
    expect([...picked]).toEqual(['/recent', '/edge'])
  })
})
