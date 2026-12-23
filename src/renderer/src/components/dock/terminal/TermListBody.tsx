// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../../store'
import { SmartRunsGroup } from '../../smartrun/SmartRunsGroup'
import { TerminalsGroup } from './TerminalsGroup'
import { useT } from '../../../i18n'

export function TermListBody(): React.JSX.Element {
  const t = useT()
  const activeId = useStore((s) => s.activeId)
  const projectId = useStore((s) => (s.activeId ? s.sessions.find((x) => x.id === s.activeId)?.projectId : undefined) ?? null)
  if (!activeId)
    return (
      <div className="pfacet-body">
        <div className="ov-empty">{t('files.noSession')}</div>
      </div>
    )
  return (
    <div className="t-list">
      {projectId && <TerminalsGroup sessionId={activeId} projectId={projectId} />}
      {projectId && <SmartRunsGroup projectId={projectId} />}
    </div>
  )
}
