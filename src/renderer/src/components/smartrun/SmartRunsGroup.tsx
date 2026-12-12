// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { SmartRunView } from '@shared/protocol'
import { useStore } from '../../store'
import { isShell, termShown } from '../../store/term-items'
import { inFolder, runWorktreeOf } from './runFolder'
import { trace } from '../lib/trace'
import { FactDot } from '../lib/FactDot'
import { ConfirmSheet } from '../sidebar/FamilySheets'
import { asksFirst } from './runMeta'
import { SmartRunMark, SmartRunRowView } from './SmartRunRowView'
import { GroupHead } from '../dock/terminal/GroupHead'
import { useT } from '../../i18n'

const log = trace('smartrun')

export { SmartRunMark } from './SmartRunRowView'

export function SmartRunsGroup({ projectId }: { projectId: string }): React.JSX.Element {
  const t = useT()
  const runs = useStore((s) => s.smartRuns[projectId])
  const folder = useStore((s) => runWorktreeOf(s, s.activeId)?.path)
  const loadSmartRuns = useStore((s) => s.loadSmartRuns)
  const openNewSmartRun = useStore((s) => s.openNewSmartRun)
  const selectedId = useStore((s) => {
    const shown = termShown(s)
    return shown && !isShell(shown) ? shown.id : null
  })

  useEffect(() => {
    void loadSmartRuns(projectId)
  }, [projectId, loadSmartRuns])

  const list = inFolder(runs ?? [], folder)
  const openNew = (): void => {
    log('newrun.open', { projectId })
    openNewSmartRun(projectId)
  }
  return (
    <div className="srun-group" role="group" aria-label={t('composer.run.group')}>
      <GroupHead icon={<SmartRunMark />} label={t('composer.run.group')} add={{ label: t('composer.run.new'), onClick: openNew }} />
      {list.map((run) => (
        <SmartRunRow key={run.id} run={run} selected={run.id === selectedId} />
      ))}
      {list.length === 0 && <div className="grp-empty">{t('composer.run.empty')}</div>}
    </div>
  )
}

function SmartRunRow({ run, selected }: { run: SmartRunView; selected: boolean }): React.JSX.Element {
  const enterSmartRun = useStore((s) => s.enterSmartRun)
  const openSmartRunConfirm = useStore((s) => s.openSmartRunConfirm)
  const runSmartRun = useStore((s) => s.runSmartRun)
  const stopSmartRun = useStore((s) => s.stopSmartRun)
  const openRunAddress = useStore((s) => s.openRunAddress)
  const updateSmartRun = useStore((s) => s.updateSmartRun)
  const pending = useStore((s) => s.smartRunPending[run.id])
  const [removing, setRemoving] = useState(false)
  return (
    <>
      <SmartRunRowView
        run={run}
        pending={pending}
        selected={selected}
        onOpen={() => enterSmartRun(run.id)}
        onRun={() => {
          if (!asksFirst(run)) return runSmartRun(run.id)
          enterSmartRun(run.id)
          openSmartRunConfirm(run.id)
        }}
        onStop={() => stopSmartRun(run.id)}
        onOpenAddress={openRunAddress}
        onRename={(name) => updateSmartRun(run.id, { name })}
        onRemove={() => setRemoving(true)}
      />
      {removing && <RemoveRunSheet run={run} onClose={() => setRemoving(false)} />}
    </>
  )
}

function RemoveRunSheet({ run, onClose }: { run: SmartRunView; onClose: () => void }): React.JSX.Element {
  const t = useT()
  const deleteSmartRun = useStore((s) => s.deleteSmartRun)
  const running = run.status === 'running'
  return (
    <ConfirmSheet
      label={t('composer.run.removeSheet')}
      className="remove-run"
      head={t('composer.run.removeHead', { name: run.name })}
      body={
        running ? (
          <>
            {t('composer.run.state.running')}
            <FactDot />
            {t('composer.run.stopsFirst')}
          </>
        ) : undefined
      }
      danger={{
        label: t('common.remove'),
        run: () => deleteSmartRun(run.id)
      }}
      onClose={onClose}
    />
  )
}
