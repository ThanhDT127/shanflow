// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentEngine } from '@shared/protocol'
import { useT } from '../../i18n'
import type { PluginsTarget } from '../../store/slices/plugins'
import { richT } from '../../i18n/rich'

export function PluginSource({ engine, focus, onOpen }: { engine: AgentEngine; focus: string; onOpen(target: PluginsTarget): void }) {
  const t = useT()
  return richT(t, 'settings.plugins.fromPlugin', {
    link: (
      <button type="button" className="mcp-plugin-lnk" data-tip={t('settings.plugins.openInPlugins')} onClick={() => onOpen({ engine, focus })}>
        {focus.split('@')[0]} ↗
      </button>
    )
  })
}
