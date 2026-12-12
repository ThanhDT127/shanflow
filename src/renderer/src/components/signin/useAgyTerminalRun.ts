// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { AgyTerminalRun } from '@shared/protocol'
import { useStore } from '../../store'
import type { TermGrid } from '../dock/terminal/termHosts'
import { useSheetTerminalRun } from './useSheetTerminalRun'

export type AgyTerm = { terminalId: string; grid: TermGrid } | 'manual' | null

export function useAgyTerminalRun(kind: AgyTerminalRun): [AgyTerm, (grid: TermGrid) => void] {
  const [term, setTerm] = useState<AgyTerm>(null)
  const sheet = useSheetTerminalRun(true)
  const run = (grid: TermGrid): void =>
    sheet.open(
      grid,
      (g) => window.api.startAgySignInTerminal(g, kind, sheetProjectId()),
      (terminalId) => setTerm(terminalId === null ? 'manual' : { terminalId, grid })
    )
  return [term, run]
}

export function sheetProjectId(): string | undefined {
  const s = useStore.getState()
  return s.sessions.find((x) => x.id === s.activeId)?.projectId ?? s.selectedProjectId ?? undefined
}
