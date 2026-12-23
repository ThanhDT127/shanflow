// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { AgentEngine, EngineSkill } from '@shared/protocol'
import type { PluginsTarget } from '../../store/slices/plugins'
import { PluginSource } from '../plugins/PluginSource'
import { CapCard, CapFoot, CapRow, CapSearch, matches, useCapCard } from './CapList'
import type { EngineSkills } from './useEngineSkills'
import type { MessageKey } from '@shared/i18n'
import { useT } from '../../i18n'

const TAG: Partial<Record<EngineSkill['scope'], MessageKey>> = {
  repo: 'composer.cap.prov.project',
  system: 'composer.cap.prov.builtIn',
  admin: 'composer.cap.prov.organization'
}

export function EngineSkillPanel({
  skills,
  engine,
  onManage,
  onPlugin
}: {
  skills: EngineSkills
  engine: AgentEngine
  onManage: () => void
  onPlugin(target: PluginsTarget): void
}) {
  const t = useT()
  const [query, setQuery] = useState('')
  const card = useCapCard()
  const { peek, show, hide } = card
  const list = skills.skills ?? []
  const shown = list.filter((s) => matches(query, s.name, s.description))
  const peeked = list.find((s) => s.path === peek?.key)
  const fixed = list.some((s) => s.readOnly)
  return (
    <div className="pill-dropdown add-panel cmenu-skill" role="group" aria-label={t('composer.skills.title')}>
      <div className="cap-head">
        <span className="cap-title">{t('composer.skills.title')}</span>
        <span className="cap-cnt">{t('composer.add.on', { count: skills.on })}</span>
      </div>
      <CapSearch value={query} placeholder={t('composer.skills.filter')} label={t('composer.skills.filterLabel')} onChange={setQuery} />
      <div className="cap-list" onMouseLeave={hide}>
        {shown.map((s) => (
          <CapRow
            key={s.path}
            on={skills.isOn(s)}
            name={s.name}
            prov={s.plugin ? t('composer.cap.prov.plugin') : TAG[s.scope] && t(TAG[s.scope]!)}
            fixed={s.readOnly || (engine === 'codex' && !s.enabled)}
            onToggle={s.readOnly || (engine === 'codex' && !s.enabled) ? undefined : () => skills.toggle(s)}
            onPeek={show(s.path)}
          >
            {skills.unsaved === s.path && (
              <span className="st-word" role="alert">
                {t('composer.cap.notSaved')}
              </span>
            )}
          </CapRow>
        ))}
        {shown.length === 0 && <div className="cap-empty">{t('composer.skills.noMatch')}</div>}
      </div>
      <CapFoot
        note={{ text: t(engine === 'codex' ? 'composer.skills.thisProject' : fixed ? 'composer.skills.alwaysOn' : 'composer.skills.everyProject') }}
        link={t('composer.skills.all')}
        onLink={onManage}
      />
      {peek && peeked && (
        <CapCard
          detail={{
            name: peeked.name,
            kind: 'skill',
            desc: peeked.description,
            src: peeked.plugin ? <PluginSource engine={engine} focus={peeked.plugin} onOpen={onPlugin} /> : peeked.path
          }}
          top={peek.top}
          card={card}
        />
      )}
    </div>
  )
}
