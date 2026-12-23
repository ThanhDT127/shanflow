// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { Project } from '@shared/protocol'
import { ENGINE_NAME } from '@shared/engines'
import { RemoveProjectSheet } from '../sidebar/RemoveProjectSheet'
import { trace } from '../lib/trace'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { ClaudeStartRows, EngineStartRows, projectSets } from './ProjectStartRows'
import { EngineTabs } from './ext/EngineTabs'
import { useExtEngine, useOfferedEngines } from './ext/ExtFrame'
import { FolderBox } from './general/FolderBox'
import { Button } from '../controls'

export { homeRelative } from './general/FolderBox'

const log = trace('settings')

function RemoveBox({ project }: { project: Project }) {
  const [asking, setAsking] = useState(false)
  const t = useT()
  return (
    <div className="sx-g pgen-rm">
      <div className="sx-box">
        <div className="sx-head" data-find="">
          <div className="sx-head-t">
            <b>{t('settings.project.remove.label')}</b>
            <span>{t('settings.project.remove.consq')}</span>
          </div>
          <Button
            small
            variant="danger"
            onClick={() => {
              log('removeProject-ask', { projectId: project.id })
              setAsking(true)
            }}
          >
            {t('settings.project.remove.button')}
          </Button>
        </div>
      </div>
      {asking && <RemoveProjectSheet project={project} onClose={() => setAsking(false)} />}
    </div>
  )
}

export function ProjectGeneralPanel({ project }: { project: Project }) {
  const offered = useOfferedEngines()
  const engine = useExtEngine()
  const pick = useStore((s) => s.setSettingsEngine)
  const t = useT()
  const setLabel = t('settings.pgen.set')
  const tabs = offered.map((e) => ({ engine: e, count: null, ...(projectSets(project, e) ? { dot: setLabel } : {}) }))
  return (
    <div className="pgen">
      <FolderBox project={project} />
      {tabs.length > 1 && <EngineTabs tabs={tabs} current={engine} onPick={pick} />}
      <div className="sx-g pgen-eng">
        {tabs.length === 1 && (
          <div className="sx-gh">
            <b>{ENGINE_NAME[engine]}</b>
          </div>
        )}
        <div className="sx-box">
          {engine === 'claude' ? <ClaudeStartRows project={project} /> : <EngineStartRows project={project} engine={engine} />}
        </div>
        <p className="sx-note">{t('settings.forNewSessions')}</p>
      </div>
      <RemoveBox project={project} />
    </div>
  )
}
