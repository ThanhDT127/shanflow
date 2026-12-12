// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEngine } from '@shared/protocol'
import { ENGINE_NAME } from '@shared/codex'
import { useT, type T } from '../../i18n'
import { useStore } from '../../store'
import { engineChanged, pluginsOn, rosterOf, type PluginRead } from '../../store/slices/plugins'
import { usePluginRead } from '../plugins/usePluginRoster'
import { Button } from '../controls'

function line(t: T, read: PluginRead | undefined): string {
  if (!read) return ''
  const roster = rosterOf(read)
  if (!roster) return t('settings.plugins.couldntLoad')
  return roster.marketplaces.some((m) => m.plugins.length > 0) ? t('settings.plugins.onCount', { count: pluginsOn(roster) }) : t('settings.controls.empty')
}

export function PluginsRow({ engine, projectId, active }: { engine: AgentEngine; projectId: string | undefined; active: boolean }) {
  const openPlugins = useStore((s) => s.openPlugins)
  const changed = useStore((s) => engineChanged(s.pluginChanges, engine))
  const read = usePluginRead(engine, projectId, active)
  const t = useT()
  return (
    <div className="set-row cfg-row">
      <div className="info">
        <span className="lbl-row">
          <b>{t('settings.plugins.title')}</b>
          {changed && (
            <span className="plg-tag" data-tip={t('settings.plugins.changedTip')}>
              {t('settings.plugins.newSessions')}
            </span>
          )}
        </span>
        <span>{line(t, read)}</span>
      </div>
      <div className="ctl">
        <Button
          small
          data-tip={t('settings.plugins.engineTip', { engine: ENGINE_NAME[engine] })}
          onClick={() => openPlugins({ engine, back: engine })}
        >
          {t('settings.openOut')}
        </Button>
      </div>
    </div>
  )
}
