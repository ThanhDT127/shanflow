// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment } from 'react'
import type { EngineSkill, ExternalEngine } from '@shared/protocol'
import { ENGINE_NAME } from '@shared/engines'
import { getT, useT } from '../../i18n'
import { useSkillSwitches } from '../composer/useSkillSwitches'
import { SideLbl } from './controls'
import { Switch } from '../controls'
import { EngLbl } from './engine-controls'
import { textRecord } from '../../i18n/lazy'

const SCOPE_LABEL = textRecord({
  user: 'settings.skills.scope.user',
  system: 'settings.skills.scope.system',
  admin: 'settings.skills.scope.admin',
  repo: 'settings.skills.scope.repo'
})

const groupOf = (s: EngineSkill): string => (s.plugin ? getT()('settings.skills.pluginGroup', { plugin: s.plugin }) : SCOPE_LABEL[s.scope])

export function EngineAppSkills({ engine, active }: { engine: ExternalEngine; active: boolean }) {
  const t = useT()
  const sw = useSkillSwitches(
    active ? engine : undefined,
    active,
    () => window.api.appEngineSkills(engine),
    (path, on) => window.api.setAppEngineSkillEnabled(engine, path, on)
  )
  const list = sw.skills ?? []
  const groups = [...new Set(list.map(groupOf))]
  return (
    <>
      <EngLbl
        engine={engine}
        text={t('settings.skills.engineSessions', { engine: ENGINE_NAME[engine] })}
        {...(list.some((s) => !s.readOnly) ? { sub: t('settings.skills.everyProject') } : {})}
      />
      {sw.skills && list.length === 0 && (
        <div className="set-row cfg-row">
          <div className="info">
            <b>{t('settings.skills.none')}</b>
          </div>
          <div className="ctl" />
        </div>
      )}
      {groups.map((g) => (
        <Fragment key={g}>
          <SideLbl>{g}</SideLbl>
          {list
            .filter((s) => groupOf(s) === g)
            .map((s) => (
              <div className="set-row skill-row" key={s.path} data-tip={s.description}>
                <div className="info">
                  <b>{s.name}</b>
                  {sw.unsaved === s.path && <span role="alert">{t('settings.notSaved')}</span>}
                </div>
                {s.readOnly ? (
                  <div className="ctl" />
                ) : (
                  <div className="ctl">
                    <Switch ariaLabel={s.name} on={sw.isOn(s)} onChange={() => sw.toggle(s)} />
                  </div>
                )}
              </div>
            ))}
        </Fragment>
      ))}
    </>
  )
}
