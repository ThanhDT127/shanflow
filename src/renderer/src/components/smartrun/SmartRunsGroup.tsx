// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { SmartRunView } from '@shared/protocol'
import { useStore } from '../../store'
import { isShell, termShown } from '../../store/term-items'
import { runRunning, runningFirst } from '../dock/terminal/runningFirst'
import { inFolder, runWorktreeOf } from './runFolder'
import { trace } from '../lib/trace'
import { FactDot } from '../lib/FactDot'
import { ConfirmSheet } from '../sidebar/FamilySheets'
import { SmartRunRowView } from './SmartRunRowView'
import { GroupHead } from '../dock/terminal/GroupHead'
import { CommandLine } from './CommandLine'
import { findIcon } from './CommandLineMenus'
import { useT } from '../../i18n'

const log = trace('smartrun')

export { SmartRunMark } from './SmartRunRowView'

export function SmartRunsGroup({ projectId }: { projectId: string }): React.JSX.Element {
  const t = useT()
  const runs = useStore((s) => s.smartRuns[projectId])
  const folder = useStore((s) => runWorktreeOf(s, s.activeId)?.path)
  const loadSmartRuns = useStore((s) => s.loadSmartRuns)
  const findHowToRun = useStore((s) => s.findHowToRun)
  const selectedId = useStore((s) => {
    const shown = termShown(s)
    return shown && !isShell(shown) ? shown.id : null
  })

  useEffect(() => {
    void loadSmartRuns(projectId)
  }, [projectId, loadSmartRuns])

  const list = inFolder(runs ?? [], folder)
  const find = (): void => {
    log('find', { projectId })
    void findHowToRun(projectId)
  }
  return (
    <div className="srun-group" role="group" aria-label={t('composer.run.group')}>
      <GroupHead
        label={t('composer.run.group')}
        count={list.length}
        add={list.length ? { label: t('composer.run.find'), icon: findIcon(), onClick: find } : undefined}
      />
      {runningFirst(list, runRunning).map((run) => (
        <SmartRunRow key={run.id} run={run} selected={run.id === selectedId} />
      ))}
      <CommandLine projectId={projectId} />
      {list.length === 0 && (
        <button type="button" className="find-row" onClick={find}>
          <span className="fr-ic">{findIcon()}</span>
          {t('composer.run.find')}
        </button>
      )}
    </div>
  )
}

function SmartRunRow({ run, selected }: { run: SmartRunView; selected: boolean }): React.JSX.Element {
  const enterSmartRun = useStore((s) => s.enterSmartRun)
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
        onRun={() => runSmartRun(run.id)}
        onStop={() => stopSmartRun(run.id)}
        onOpenAddress={openRunAddress}
        onRename={(name) => updateSmartRun(run.id, { name })}
        onRemove={() => setRemoving(true)}
      />
      {removing && <RemoveRunSheet run={run} onClose={() => setRemoving(false)} />}
    </>
  )
}

export function RemoveRunSheet({ run, onClose }: { run: SmartRunView; onClose: () => void }): React.JSX.Element {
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
