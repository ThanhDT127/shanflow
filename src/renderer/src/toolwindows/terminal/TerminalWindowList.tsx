// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { SmartRunView } from '@shared/protocol'
import { TermRow } from '../../components/dock/terminal/TermRow'
import { shellState } from '../../components/dock/terminal/shellState'
import { disposeHost } from '../../components/dock/terminal/termHosts'
import { SmartRunMark, SmartRunRowView } from '../../components/smartrun/SmartRunRowView'
import { TerminalToolGlyph } from '../../components/icons'
import { GroupHead } from '../../components/dock/terminal/GroupHead'
import { asksFirst } from '../../components/smartrun/runMeta'
import { clearRunPending, markRunPending, selectInWindow, useTerminalWindow } from './terminalWindowState'
import type { MessageKey } from '@shared/i18n'
import { getT, useT } from '../../i18n'

const NOTE_MS = 4000

const OPEN_NOTE: Record<string, MessageKey> = {
  limit: 'files.terminal.note.limit',
  'no-pty': 'files.terminal.note.noPty',
  'spawn-failed': 'files.terminal.note.spawnFailed',
  'session-not-found': 'files.terminal.note.notReady'
}

export function runSmartRunInWindow(run: SmartRunView): void {
  markRunPending(run.id, 'starting')
  void window.api.runSmartRun(run.id)
}

export function stopSmartRunInWindow(run: SmartRunView): void {
  markRunPending(run.id, 'stopping')
  void window.api.stopSmartRun(run.id)
}

export function restartSmartRunInWindow(run: SmartRunView): void {
  markRunPending(run.id, 'restarting')
  void window.api
    .restartSmartRun(run.id)
    .catch(() => {})
    .finally(() => clearRunPending(run.id, 'restarting'))
}

export const openRunAddressInWindow = (url: string): void => void window.open(url)

export const riskWaits = (): string => getT()('files.terminal.runFromMain')

export function TerminalWindowList(): React.JSX.Element {
  const t = useT()
  const { terminals, runs, pending, sel, scope } = useTerminalWindow()
  const [note, setNote] = useState<MessageKey | null>(null)

  useEffect(() => {
    if (!note) return
    const timer = setTimeout(() => setNote(null), NOTE_MS)
    return () => clearTimeout(timer)
  }, [note])

  const onNew = async (): Promise<void> => {
    if (!scope) return
    const res = await window.api.openTerminal(scope.sessionId, { cols: 80, rows: 24 }).catch(() => null)
    if (res && 'terminalId' in res) selectInWindow({ kind: 'shell', id: res.terminalId })
    else setNote(OPEN_NOTE[res?.reason ?? 'no-pty'] ?? null)
  }

  return (
    <aside className="tw-list t-list" aria-label={t('files.terminal.group')}>
      <div className="term-group" role="group" aria-label={t('files.terminal.group')}>
        <GroupHead
          icon={<TerminalToolGlyph />}
          label={t('files.terminal.group')}
          add={{ label: t('files.terminal.new'), onClick: () => void onNew() }}
        />
        {terminals.map((term) => (
          <TermRow
            key={term.terminalId}
            info={term}
            state={shellState(term)}
            selected={sel?.kind === 'shell' && sel.id === term.terminalId}
            onOpen={() => selectInWindow({ kind: 'shell', id: term.terminalId })}
            onRename={(name) => void window.api.renameTerminal(term.terminalId, name)}
            onRemove={
              term.exit
                ? () => {
                    disposeHost(term.terminalId)
                    void window.api.closeTerminal(term.terminalId)
                  }
                : undefined
            }
          />
        ))}
        {terminals.length === 0 && <div className="grp-empty">{t('files.terminal.empty')}</div>}
        {note && (
          <div className="term-note" role="status">
            {t(note)}
          </div>
        )}
      </div>
      <div className="srun-group" role="group" aria-label={t('files.terminal.runs')}>
        <GroupHead icon={<SmartRunMark />} label={t('files.terminal.runs')} />
        {runs.length === 0 && <div className="grp-empty">{t('composer.run.empty')}</div>}
        {runs.map((run) => (
          <SmartRunRowView
            key={run.id}
            run={run}
            pending={pending[run.id]}
            selected={sel?.kind === 'run' && sel.id === run.id}
            onOpen={() => selectInWindow({ kind: 'run', id: run.id })}
            onRun={() => runSmartRunInWindow(run)}
            onStop={() => stopSmartRunInWindow(run)}
            onOpenAddress={openRunAddressInWindow}
            runWaiting={asksFirst(run) ? riskWaits() : undefined}
            worktree={run.worktree?.name}
          />
        ))}
      </div>
    </aside>
  )
}
