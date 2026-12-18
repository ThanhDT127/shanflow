// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { OptionOverrides, OptionPatch, PaletteItem, PluginRoster, SkillUse } from '@shared/protocol'
import { isJustNow, relTime } from '../components/lib/rel-time'
import type { SkillInfo } from './types'
import { getT } from '../i18n'

export function skillsOf(overrides: OptionOverrides | undefined): string[] | undefined {
  return overrides?.skills
}

export function skillsPatch(v: string[] | null): OptionPatch {
  return { skills: v }
}

export function skillsOffOf(overrides: OptionOverrides | undefined): string[] | undefined {
  return overrides?.skillsOff
}

export function skillsOffPatch(off: string[] | null): OptionPatch {
  return { skillsOff: off, skills: null }
}

export function isSkillOn(name: string, off: readonly string[]): boolean {
  return !off.includes(name)
}

export function migrateOff(picked: readonly string[], found: readonly string[]): string[] {
  return found.filter((n) => !picked.includes(n))
}

export function migrationPatch(overrides: OptionOverrides | undefined, found: readonly string[]): OptionPatch | null {
  const picked = overrides?.skills
  return picked !== undefined && overrides?.skillsOff === undefined ? skillsOffPatch(migrateOff(picked, found)) : null
}

export function tierOff(overrides: OptionOverrides | undefined, found: readonly string[]): string[] | undefined {
  return overrides?.skillsOff ?? (overrides?.skills && migrateOff(overrides.skills, found))
}

export function effectiveOff(
  sessionOverrides: OptionOverrides | undefined,
  projectOverrides: OptionOverrides | undefined,
  found: readonly string[]
): string[] {
  return tierOff(sessionOverrides, found) ?? tierOff(projectOverrides, found) ?? []
}

export function switchSkills(off: readonly string[], names: readonly string[], on: boolean): string[] {
  const rest = off.filter((n) => !names.includes(n))
  return on ? rest : [...rest, ...names]
}

export type SkillTierState = 'inherit' | 'none' | 'pick'
export function tierState(v: string[] | undefined): SkillTierState {
  return v === undefined ? 'inherit' : v.length === 0 ? 'none' : 'pick'
}

export function fromPalette(items: PaletteItem[]): SkillInfo[] {
  return items
    .filter((i) => i.kind === 'skill' && (i.source === 'project' || i.source === 'user'))
    .map((i) => ({
      name: i.name,
      scope: i.source as SkillInfo['scope'],
      ...(i.description ? { description: i.description } : {})
    }))
}

export function pluginSkills(roster: PluginRoster | undefined): SkillInfo[] {
  const on = (roster?.marketplaces ?? []).flatMap((m) => m.plugins).filter((p) => p.enabled)
  return on
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((p) =>
      p.parts
        .filter((x) => x.kind === 'skills')
        .map((x) => ({ name: `${p.name}:${x.name}`, scope: 'plugin' as const, plugin: p.name, ...(x.description ? { description: x.description } : {}) }))
    )
}

function activeSet(v: string[] | undefined, inherit: Set<string>, all: string[]): Set<string> {
  if (v === undefined) return inherit
  const discovered = new Set(all)
  return new Set(v.filter((n) => discovered.has(n)))
}

export function projectSkillSet(
  projectOverrides: OptionOverrides | undefined,
  all: string[]
): Set<string> {
  return activeSet(skillsOf(projectOverrides), new Set(all), all)
}

export function effectiveSkills(
  sessionOptions: OptionOverrides | undefined,
  projectOverrides: OptionOverrides | undefined,
  all: string[]
): Set<string> {
  return activeSet(skillsOf(sessionOptions), projectSkillSet(projectOverrides, all), all)
}

export function seedFrom(above: Set<string>, all: string[]): string[] {
  return above.size ? [...above] : [...all]
}

export function skillUse(usage: Record<string, SkillUse>, name: string): SkillUse | undefined {
  return usage[name] ?? usage[name.slice(name.lastIndexOf(':') + 1)]
}

export function doctorLine(use: SkillUse | undefined, tokens: number | undefined, now = Date.now()): string {
  const t = getT()
  const ago = use && (isJustNow(use.lastUsedAt, now) ? t('chrome.time.justNow') : t('chrome.time.ago', { time: relTime(use.lastUsedAt, now) }))
  const runs = use?.usageCount ? t('chrome.skills.uses', { count: use.usageCount, ago: ago ?? '' }) : t('chrome.skills.neverUsed')
  return tokens === undefined ? runs : t('chrome.skills.tokensATurn', { runs, tokens })
}
