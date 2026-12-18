// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState, type ReactNode } from 'react'
import type { AgentEngine } from '@shared/protocol'
import { ENGINE_NAME } from '@shared/codex'
import { useT } from '../../../i18n'
import { Switch } from '../../controls'
import { ExtFrame, tabCount, useExtEngine, type ExtPaneProps } from './ExtFrame'
import { ExtItem } from './ExtItem'
import { ExtEmpty, ExtGroup, ExtNote, ExtToolbar, FromPlugins } from './ExtParts'
import { filterGroups, type SkillGroup, type SkillTab } from './skill-model'
import { useAppSkills, useProjectSkills, type SkillTabs } from './useSkillTabs'

const ENGINES: readonly AgentEngine[] = ['claude', 'codex', 'antigravity']

function Group({ g }: { g: SkillGroup }) {
  const t = useT()
  return (
    <ExtGroup heading={g.heading} count={g.count} right={g.right}>
      {g.rows.map((r) => (
        <ExtItem
          key={r.key}
          name={r.name}
          inline={r.description}
          tip={r.tip}
          state={r.state}
          detail={r.unsaved && <span role="alert">{t('settings.notSaved')}</span>}
          detailTone={r.unsaved ? 'err' : undefined}
        >
          {r.toggle && <Switch ariaLabel={r.name} on={!!r.on} onChange={r.toggle} tip={r.switchTip} />}
        </ExtItem>
      ))}
    </ExtGroup>
  )
}

function SkillsBody({ tab }: { tab: SkillTab }) {
  const t = useT()
  const [filter, setFilter] = useState('')
  const shown = filterGroups(tab.groups, filter)
  const plugins = shown.filter((g) => g.plugin)
  const q = filter.trim()
  return (
    <>
      <ExtToolbar filter={filter} onFilter={setFilter} placeholder={t('settings.ext.filter.skills')} />
      {tab.note && <ExtNote>{tab.note}</ExtNote>}
      {shown.filter((g) => !g.plugin).map((g) => <Group key={g.key} g={g} />)}
      {plugins.length > 0 && (
        <FromPlugins>
          {plugins.map((g) => (
            <Group key={g.key} g={g} />
          ))}
        </FromPlugins>
      )}
      {q && shown.length === 0 && <ExtEmpty title={t('settings.ext.skills.noMatch', { q })} />}
    </>
  )
}

function SkillsFrame({ tabs }: { tabs: SkillTabs }): ReactNode {
  const t = useT()
  const current = useExtEngine()
  return (
    <ExtFrame
      tabs={ENGINES.map((engine) => {
        const n = tabs[engine].total
        return { engine, count: n === 0 ? 'none' : tabCount(n, engine, current), why: t('settings.ext.skills.none', { engine: ENGINE_NAME[engine] }) }
      })}
    >
      {(engine) => <SkillsBody key={engine} tab={tabs[engine]} />}
    </ExtFrame>
  )
}

function AppSkills({ project, active }: ExtPaneProps) {
  return <SkillsFrame tabs={useAppSkills(project, active)} />
}

function ProjectSkills({ project, active }: ExtPaneProps) {
  return <SkillsFrame tabs={useProjectSkills(project!, active)} />
}

export function SkillsPane(props: ExtPaneProps) {
  return props.scope === 'app' ? <AppSkills {...props} /> : <ProjectSkills {...props} />
}
