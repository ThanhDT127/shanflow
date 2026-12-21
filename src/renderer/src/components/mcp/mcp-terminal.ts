// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../store'

const POLL_MS = 100
const QUIET_MS = 300
const MAX_WAIT_MS = 5_000

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

async function promptDrawn(terminalId: string): Promise<void> {
  let last = ''
  let still = 0
  for (let waited = 0; waited < MAX_WAIT_MS; waited += POLL_MS) {
    await sleep(POLL_MS)
    const text = (await window.api.terminalSnapshot(terminalId).catch(() => null))?.excerpt.text ?? ''
    still = text && text === last ? still + POLL_MS : 0
    last = text
    if (still >= QUIET_MS) return
  }
}

export async function openTerminalTyped(sessionId: string, command: string): Promise<boolean> {
  const res = await window.api.openTerminal(sessionId, { cols: 80, rows: 24 }).catch(() => null)
  if (!res || 'unavailable' in res) return false
  const s = useStore.getState()
  const projectId = s.sessions.find((x) => x.id === sessionId)?.projectId
  if (projectId) await s.loadTerminals(projectId)
  s.enterTerminal(res.terminalId)
  await promptDrawn(res.terminalId)
  window.api.sendPtyInput({ terminalId: res.terminalId, kind: 'data', data: command })
  return true
}
