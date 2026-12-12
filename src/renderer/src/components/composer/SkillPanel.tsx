// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { SkillInfo } from '../../store/types'
import type { PluginsTarget } from '../../store/slices/plugins'
import { PluginSource } from '../plugins/PluginSource'
import type { SessionSkills } from './useSessionSkills'
import type { MessageKey } from '@shared/i18n'
import { CapCard, CapFoot, CapRow, CapSearch, FIRST_TURN_NOTE, matches, useCapCard, type CapDetail } from './CapList'
import { useT } from '../../i18n'

const PROV: Partial<Record<SkillInfo['scope'], MessageKey>> = { project: 'composer.cap.prov.project', plugin: 'composer.cap.prov.plugin' }

const detailOf = (s: SkillInfo, onPlugin: (target: PluginsTarget) => void): CapDetail => ({
  name: s.name,
  kind: 'skill',
  desc: s.description,
  src: s.plugin ? (
    <PluginSource engine="claude" focus={s.plugin} onOpen={onPlugin} />
  ) : (
    `${s.scope === 'user' ? '~/' : ''}.claude/skills/${s.name}/SKILL.md`
  )
})

export function SkillPanel({ skills, onManage, onPlugin }: { skills: SessionSkills; onManage: () => void; onPlugin(target: PluginsTarget): void }) {
  const { skills: list, eff, active, hasOverride, toggle, reset } = skills
  const t = useT()
  const [query, setQuery] = useState('')
  const card = useCapCard()
  const { peek, show, hide } = card
  const shown = (list ?? []).filter((s) => matches(query, s.name, s.description))
  const peeked = list?.find((s) => s.name === peek?.key)
  return (
    <div className="pill-dropdown add-panel cmenu-skill" role="group" aria-label={t('composer.skills.title')}>
      <div className="cap-head">
        <span className="cap-title">{t('composer.skills.title')}</span>
        <span className="cap-cnt">{t('composer.add.on', { count: active })}</span>
        {hasOverride && (
          <button
            type="button"
            className="cap-all"
            onClick={reset}
          >
            {t('composer.skills.reset')}
          </button>
        )}
      </div>
      <CapSearch value={query} placeholder={t('composer.skills.filter')} label={t('composer.skills.filterLabel')} onChange={setQuery} />
      <div className="cap-list" onMouseLeave={hide}>
        {shown.map((s) => (
          <CapRow
            key={s.name}
            on={eff.has(s.name)}
            name={s.name}
            prov={PROV[s.scope] && t(PROV[s.scope]!)}
            onToggle={() => toggle(s.name)}
            onPeek={show(s.name)}
          />
        ))}
        {shown.length === 0 && <div className="cap-empty">{t('composer.skills.noMatch')}</div>}
      </div>
      <CapFoot link={t('composer.skills.all')} onLink={onManage} {...(skills.atStart ? { note: FIRST_TURN_NOTE } : {})} />
      {peek && peeked && <CapCard detail={detailOf(peeked, onPlugin)} top={peek.top} card={card} />}
    </div>
  )
}
