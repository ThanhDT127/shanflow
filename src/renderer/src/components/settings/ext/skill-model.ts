// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import type { EngineSkill } from '@shared/protocol'

export interface SkillRow {
  key: string
  name: string
  description?: string | undefined
  tip?: string | undefined
  state?: ReactNode
  on?: boolean | undefined
  toggle?: ((on: boolean) => void) | undefined
  switchTip?: string | undefined
  unsaved?: boolean | undefined
}

export interface SkillGroup {
  key: string
  heading: ReactNode
  title: string
  count: string | number
  rows: SkillRow[]
  plugin?: boolean | undefined
  right?: ReactNode
}

export interface SkillTab {
  total: number | undefined
  note: ReactNode
  groups: SkillGroup[]
}

export function filterGroups(groups: SkillGroup[], query: string): SkillGroup[] {
  const q = query.trim().toLowerCase()
  if (!q) return groups
  return groups.flatMap((g) => {
    if (g.title.toLowerCase().includes(q)) return [g]
    const rows = g.rows.filter((r) => r.name.toLowerCase().includes(q) || !!r.description?.toLowerCase().includes(q))
    return rows.length ? [{ ...g, rows }] : []
  })
}

export const skillFolder = (path: string): string => path.split(/[\\/]/).slice(-4, -2).join('/')

export const realPath = (s: EngineSkill): string | undefined => (s.path.startsWith('plugin:') ? undefined : s.path)

export const shortPlugin = (id: string): string => id.split('@')[0]!
