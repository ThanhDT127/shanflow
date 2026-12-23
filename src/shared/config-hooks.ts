// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ConfigHook, ConfigOrigin } from './protocol'

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export function hookRows(config: unknown, origin: ConfigOrigin, file: string, plugin?: string): ConfigHook[] {
  const events = isRecord(config) && isRecord(config.hooks) ? config.hooks : {}
  return Object.entries(events).flatMap(([event, groups]) =>
    (Array.isArray(groups) ? groups : []).flatMap((group: unknown) => {
      const matcher = isRecord(group) && typeof group.matcher === 'string' ? group.matcher : ''
      const hooks = isRecord(group) && Array.isArray(group.hooks) ? group.hooks : []
      return hooks.flatMap((h: unknown): ConfigHook[] => {
        const runs = isRecord(h) ? [h.command, h.url, h.prompt].find((v): v is string => typeof v === 'string') : undefined
        return runs === undefined ? [] : [{ event, matcher, command: runs, origin, file, ...(plugin ? { plugin } : {}) }]
      })
    })
  )
}
