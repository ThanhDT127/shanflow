// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment, useEffect, useState } from 'react'
import type { Project, SkillDoctorFacts } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import type { SkillInfo } from '../../store/types'
import { trace } from '../lib/trace'
import { doctorLine, pluginSkills, projectSkillSet, skillUse, skillsOf, skillsPatch, tierState, type SkillTierState } from '../../store/skills'
import { changedSinceOpen, pluginKey, rosterOf } from '../../store/slices/plugins'
import { usePluginRead } from '../plugins/usePluginRoster'
import { InfoDot, ResetLink, SideLbl } from './controls'
import { Segmented, Switch } from '../controls'
import { FilterField } from '../lib/FilterField'
import { onFilterEscape } from '../lib/overlay/escape'
import { matchingSkills } from './skill-filter'
import { EngLbl, useShowEngines } from './engine-controls'
import { Facts } from '../lib/FactDot'
import { richT } from '../../i18n/rich'

const log = trace('settings')

export function ProjectSkillsPanel({ project }: { project: Project }) {
  const t = useT()
  const teach = t('settings.skills.focus.teach')
  const onDisk = useStore((s) => s.skills[project.id])
  const loadSkills = useStore((s) => s.loadSkills)
  const setProjectSetting = useStore((s) => s.setProjectSetting)
  const showEngines = useShowEngines()
  const plugins = rosterOf(usePluginRead('claude', project.id))
  const changes = useStore((s) => s.pluginChanges)
  const openPlugins = useStore((s) => s.openPlugins)
  const skills = onDisk && [...onDisk, ...pluginSkills(plugins)]

  useEffect(() => {
    if (!onDisk) loadSkills(project.id)
  }, [project.id, onDisk, loadSkills])

  const sessionId = useStore((s) => (s.sessions.find((x) => x.id === s.activeId)?.projectId === project.id ? s.activeId : null))
  const [doctor, setDoctor] = useState<SkillDoctorFacts | null>(null)
  const [query, setQuery] = useState('')
  useEffect(() => {
    let live = true
    void window.api.readSkillDoctor(sessionId).then((d) => live && setDoctor(d))
    return () => {
      live = false
    }
  }, [sessionId])

  const all = (skills ?? []).map((s) => s.name)

  const pluginNames = [...new Set((skills ?? []).flatMap((s) => (s.plugin ? [s.plugin] : [])))]
  const idOf = (name: string): string => (plugins?.marketplaces ?? []).flatMap((m) => m.plugins).find((p) => p.name === name)?.id ?? name
  const pluginHeading = (name: string): React.ReactNode => (
    <>
      {richT(t, 'settings.skills.pluginGroup', {
        plugin: (
          <button type="button" className="plug-lnk" data-tip={t('settings.plugins.openInPlugins')} onClick={() => openPlugins({ engine: 'claude', focus: idOf(name), back: 'skillsproj' })}>
            {name} ↗
          </button>
        )
      })}
    </>
  )
  const pluginTag = (name: string): React.ReactNode =>
    changedSinceOpen(changes[pluginKey('claude', idOf(name))]) && (
      <span className="plg-tag" data-tip={t('settings.plugins.changedTip')}>
        {t('settings.plugins.newSessions')}
      </span>
    )
  const value = skillsOf(project.settings)
  const active = projectSkillSet(project.settings, all)
  const state = tierState(value)

  const setTier = (next: SkillTierState): void => {
    const v = next === 'inherit' ? null : next === 'none' ? [] : [...all]
    log('write', { scope: 'project', key: 'skillTier', value: next })
    setProjectSetting(project.id, skillsPatch(v))
  }

  const toggle = (name: string): void => {
    const base = value ?? [...active]
    const next = base.includes(name) ? base.filter((n) => n !== name) : [...base, name]
    log('write', { scope: 'project', key: 'skillToggle', name, on: !base.includes(name), count: next.length })
    setProjectSetting(project.id, skillsPatch(next))
  }

  const group = (label: React.ReactNode, heading: string, list: SkillInfo[], tag?: React.ReactNode): React.JSX.Element | null => {
    const shown = matchingSkills(list, heading, query)
    if (shown.length === 0) return null
    const on = list.filter((s) => active.has(s.name)).length
    const count = ` · ${state === 'inherit' ? t('settings.skills.allOn') : state === 'none' ? t('settings.skills.allOff') : t('settings.skills.someOn', { on, total: list.length })}`
    return (
      <>
        <SideLbl>
          {label}
          <span className="sk-count">
            <Facts text={count} />
          </span>
          {tag}
        </SideLbl>
        {shown.map((s) => {
          const isOn = state === 'inherit' ? true : state === 'none' ? false : active.has(s.name)
          const use = doctor ? skillUse(doctor.usage, s.name) : undefined
          const tokens = doctor?.listingTokens?.[s.name]
          return (
            <div className="set-row skill-row" key={s.name}>
              <div className="info">
                <b>{s.plugin ? s.name.slice(s.plugin.length + 1) : s.name}</b>
                {doctor && (
                  <span className={`sk-use${!use?.usageCount && tokens ? ' unused' : ''}`}>
                    <Facts text={doctorLine(use, tokens)} />
                  </span>
                )}
              </div>
              <div className="ctl">
                {state === 'pick' ? (
                  <Switch ariaLabel={s.name} on={isOn} onChange={() => toggle(s.name)} />
                ) : (
                  <span className="sk-state">{isOn ? t('settings.on') : t('settings.off')}</span>
                )}
              </div>
            </div>
          )
        })}
      </>
    )
  }

  const list = skills ?? []
  const groups = [
    ['project', group(t('settings.skills.group.project'), t('settings.skills.group.project'), list.filter((s) => s.scope === 'project'))],
    ['personal', group(t('settings.skills.group.personal'), t('settings.skills.group.personal'), list.filter((s) => s.scope === 'user'))],
    ...pluginNames.map((name) => [
      `plugin ${name}`,
      group(pluginHeading(name), t('settings.skills.pluginGroup', { plugin: name }), list.filter((s) => s.plugin === name), pluginTag(name))
    ])
  ].flatMap(([key, el]) => (el ? [<Fragment key={key as string}>{el}</Fragment>] : []))

  return (
    <>
      {showEngines && <EngLbl engine="claude" text={t('settings.skills.engineSessions', { engine: 'Claude' })} />}
      <div className={`set-row sk-focus${state !== 'inherit' ? ' over' : ''}`} data-teach={teach}>
        <div className="info">
          <span className="lbl-row">
            <b>{t('settings.skills.focus.label')}</b>
            <InfoDot teach={teach} />
          </span>
          <span>{t('settings.skills.focus.consq')}</span>
        </div>
        <div className={`ctl${state !== 'inherit' ? ' overridden' : ''}`}>
          <Segmented<SkillTierState>
            ariaLabel={t('settings.skills.focus.label')}
            options={[
              { value: 'inherit', label: t('settings.skills.focus.inherit') },
              { value: 'pick', label: t('settings.skills.focus.pick') },
              { value: 'none', label: t('settings.skills.focus.none') }
            ]}
            value={state}
            onChange={setTier}
          />
          {state !== 'inherit' && (
            <ResetLink label={t('settings.skills.focus.reset')} onClick={() => setTier('inherit')} />
          )}
        </div>
      </div>

      {skills && all.length === 0 ? (
        <div className="set-row cfg-row">
          <div className="info">
            <b>{t('settings.skills.noneFound')}</b>
            <span>
              {t('settings.skills.whereTheyLive', { project: '.claude/skills/<name>/SKILL.md', user: '~/.claude/skills' })}
            </span>
          </div>
          <div className="ctl" />
        </div>
      ) : (
        <>
          <FilterField
            icon
            className="sk-search"
            onClear={() => setQuery('')}
            clearTitle={t('common.clear')}
            placeholder={t('settings.skills.filter')}
            aria-label={t('settings.skills.filter')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onFilterEscape(query, () => setQuery(''))}
          />
          {groups.length ? groups : query.trim() && <p className="sc-empty">{t('settings.skills.noMatch', { q: query.trim() })}</p>}
        </>
      )}
    </>
  )
}
