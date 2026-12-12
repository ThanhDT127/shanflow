// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { TerminalInfo } from '@shared/protocol'
import { ENGINE_NAME } from '@shared/codex'
import { useStore } from '../../../store'
import { sessionEngineOf } from '../../../store/context-window'
import { isShell, termShown, terminalsFull } from '../../../store/term-items'
import type { OpenTerminalFailure } from '../../../store/slices/terminal'
import { trace } from '../../lib/trace'
import { useKill } from './KillConfirm'
import { useShellState } from './termLive'
import { TermRow } from './TermRow'
import { GroupHead } from './GroupHead'
import { keyTip } from '../../lib/chords'
import type { MessageKey } from '@shared/i18n'
import { useT } from '../../../i18n'
import { TerminalToolGlyph } from '../../icons'

const log = trace('terminal')

const NOTE_MS = 4000

const RETRY_NOTE: Partial<Record<OpenTerminalFailure, MessageKey>> = {
  'spawn-failed': 'files.terminal.note.spawnFailed',
  'session-not-found': 'files.terminal.note.notReady'
}

export function TerminalsGroup({ sessionId, projectId }: { sessionId: string; projectId: string }): React.JSX.Element {
  const t = useT()
  const list = useStore((s) => s.terminals[projectId])
  const loadTerminals = useStore((s) => s.loadTerminals)
  const createTerminal = useStore((s) => s.createTerminal)
  const [unavailable, setUnavailable] = useState(false)
  const [note, setNote] = useState<MessageKey | null>(null)

  useEffect(() => {
    void loadTerminals(projectId)
  }, [projectId, loadTerminals])

  useEffect(() => {
    if (!note) return
    const timer = setTimeout(() => setNote(null), NOTE_MS)
    return () => clearTimeout(timer)
  }, [note])

  const terminals = list ?? []
  const full = terminalsFull(terminals)
  const newReason = full
    ? t('files.terminal.limit')
    : unavailable
      ? t('files.terminal.unavailable')
      : null

  const onNew = async (): Promise<void> => {
    log('terminal.new', { sessionId })
    const reason = await createTerminal(sessionId)
    if (reason === 'no-pty') setUnavailable(true)
    else setNote((reason && RETRY_NOTE[reason]) ?? null)
  }

  return (
    <div className="term-group" role="group" aria-label={t('files.terminal.group')}>
      <GroupHead
        icon={<TerminalToolGlyph />}
        label={t('files.terminal.group')}
        add={{ label: t('files.terminal.new'), onClick: () => void onNew(), disabled: newReason, keys: keyTip('newInPanel') }}
      />
      {terminals.map((term) => (
        <TerminalRow key={term.terminalId} info={term} />
      ))}
      {terminals.length === 0 && <div className="grp-empty">{t('files.terminal.empty')}</div>}
      {note && (
        <div className="term-note" role="status">
          {t(note)}
        </div>
      )}
    </div>
  )
}

function TerminalRow({ info }: { info: TerminalInfo }): React.JSX.Element {
  const state = useShellState(info.terminalId)
  const enterTerminal = useStore((s) => s.enterTerminal)
  const renameTerminal = useStore((s) => s.renameTerminal)
  const engine = useStore((s) => sessionEngineOf(s, info.sessionId))
  const selected = useStore((s) => {
    const shown = termShown(s)
    return shown != null && isShell(shown) && shown.terminalId === info.terminalId
  })
  const kill = useKill(info)
  return (
    <>
      <TermRow
        info={info}
        state={state}
        selected={selected}
        by={ENGINE_NAME[engine]}
        onOpen={() => enterTerminal(info.terminalId)}
        onRename={(name) => renameTerminal(info.projectId, info.terminalId, name)}
        onRemove={() => void kill.ask()}
      />
      {kill.sheet}
    </>
  )
}
