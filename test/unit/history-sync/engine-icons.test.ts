import { beforeAll, describe, expect, it, vi } from 'vitest'
import { SettingsStore } from '../../../src/main/store/settings-store'
import type { Persistence } from '../../../src/main/store/store'

function store(settings: Record<string, unknown>): SettingsStore {
  const persist = { data: { settings, projects: [] }, flush: () => undefined, withBatch: <T>(fn: () => T) => fn() }
  return new SettingsStore(persist as unknown as Persistence)
}

describe('session engine icons setting', () => {
  it('shows the icons by default', () => {
    expect(store({}).getSettings().sessionEngineIcons).toBe('always')
  })

  it('keeps a saved choice of hover', () => {
    expect(store({ sessionEngineIcons: 'hover' }).getSettings().sessionEngineIcons).toBe('hover')
  })

  it('treats an unknown value as the default', () => {
    expect(store({ sessionEngineIcons: 'sometimes' }).getSettings().sessionEngineIcons).toBe('always')
  })
})

type Probe = (get: () => Record<string, unknown>) => Promise<void>
let probeUnknownEngines: Probe

beforeAll(async () => {
  vi.stubGlobal('window', { api: {}, addEventListener: () => undefined })
  probeUnknownEngines = (await import('../../../src/renderer/src/store/slices/sign-in')).probeUnknownEngines as unknown as Probe
})

describe('engine check at launch', () => {
  it('runs a full check only for engines the quick read left unknown', async () => {
    const calls: Array<[unknown, unknown]> = []
    const state = {
      engineAuth: { codex: { state: 'unknown' }, antigravity: { state: 'ready' } },
      loadEngineAuth: async (recheck: unknown, engine: unknown) => void calls.push([recheck, engine])
    }
    await probeUnknownEngines(() => state)
    expect(calls).toEqual([[undefined, 'codex']])
  })

  it('checks every engine the quick read did not report', async () => {
    const calls: unknown[] = []
    const state = { engineAuth: {}, loadEngineAuth: async (_r: unknown, engine: unknown) => void calls.push(engine) }
    await probeUnknownEngines(() => state)
    expect(calls.sort()).toEqual(['antigravity', 'codex'])
  })
})
