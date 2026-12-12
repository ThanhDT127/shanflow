// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { QuitProcess } from '@shared/protocol'
import { useStore } from '../../store'
import { TerminalToolGlyph } from '../icons'
import { SmartRunMark } from '../smartrun/SmartRunRowView'
import { trace } from '../lib/trace'
import { processRowText } from './quit-process'
import { useT } from '../../i18n'
import { Button } from '../controls'

const log = trace('quit')

export function useQuitProcesses(): readonly QuitProcess[] | null {
  const [processes, setProcesses] = useState<readonly QuitProcess[] | null>(null)
  useEffect(() => {
    void window.api
      .quitProcesses()
      .catch((e: unknown) => {
        log.error('quit processes failed', e)
        return []
      })
      .then(setProcesses)
  }, [])
  return processes
}

async function showProcess(p: QuitProcess): Promise<void> {
  const s = useStore.getState()
  s.dismissQuitSheet()
  if (p.kind === 'terminal') {
    if (s.activeId !== p.sessionId) await s.openSession(p.sessionId)
    const projectId = s.sessions.find((x) => x.id === p.sessionId)?.projectId
    if (projectId) await s.loadTerminals(projectId)
    return useStore.getState().enterTerminal(p.terminalId)
  }
  if (p.kind !== 'run') return
  const active = s.sessions.find((x) => x.id === s.activeId)
  if (active?.projectId !== p.projectId) {
    const latest = s.sessions.filter((x) => x.projectId === p.projectId).sort((a, b) => b.lastActiveAt - a.lastActiveAt)[0]
    if (latest) await s.openSession(latest.id)
  }
  await s.loadSmartRuns(p.projectId)
  useStore.getState().enterSmartRun(p.runId)
}

function useOwner(p: QuitProcess): { session?: string; project?: string } {
  const sessionId = p.kind === 'terminal' ? p.sessionId : undefined
  const session = useStore((s) => s.sessions.find((x) => x.id === sessionId) ?? s.archivedSessions.find((x) => x.id === sessionId))
  const projectId = p.kind === 'run' ? p.projectId : session?.projectId
  const project = useStore((s) => s.projects.find((x) => x.id === projectId)?.name)
  return { ...(session && { session: session.title }), ...(project && { project }) }
}

export function QuitProcessRow({ process }: { process: QuitProcess }) {
  const text = processRowText(process, useOwner(process))
  const t = useT()
  return (
    <li className="proc">
      <span className="gl">{process.kind === 'run' ? <SmartRunMark className="run" /> : <TerminalToolGlyph />}</span>
      <span className="nm" data-tip={text.tip}>
        <span className={`nm-t${text.mono ? ' cmd' : ''}`}>{text.name}</span>
      </span>
      {text.where && <span className="sz">{text.where}</span>}
      <span className="acts">
        {text.show !== undefined && (
          <Button
            className="show"
            aria-label={t('chrome.quit.showName', { name: text.show })}
            data-tip={t('chrome.quit.showTip')}
            onClick={() => void showProcess(process)}
          >
            {t('chrome.quit.show')}
          </Button>
        )}
      </span>
    </li>
  )
}
