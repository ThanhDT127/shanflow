// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { InAppPlacement } from '@shared/protocol'
import type { useStore } from '../../store'
import type { BrowserPlacement } from '../../store/slices/browser'
import { getT } from '../../i18n'
import { RAIL_LABEL, type RailTarget } from '../../rail'
import { PLACEMENT_LABEL, type PlacementMode } from '../lib/placement/mode'
import { FILES_RUNGS } from '../../fileviewer/filesPlacement'
import { REVIEW_RUNGS } from '../review/placement'
import { TERMINAL_MODES } from '../dock/terminal/terminalTool'
import { TASKS_MODES } from '../agents/tasks-modes'
import { BOARD_MODES } from '../board/board-modes'
import type { Row } from './commandRows'

type AppState = ReturnType<typeof useStore.getState>

type PlacedTool = RailTarget | 'board'

interface Placed {
  tool: PlacedTool
  modes: readonly PlacementMode[]
  place: (s: AppState, m: PlacementMode) => void
}

const inApp = (m: PlacementMode): InAppPlacement => m as InAppPlacement

const PLACED: readonly Placed[] = [
  { tool: 'details', modes: ['popover', 'float', 'dock', 'full'], place: (s, m) => s.setDetailsPlacement(m) },
  {
    tool: 'browser',
    modes: ['popover', 'float', 'dock', 'full', 'window'],
    place: (s, m) => (m === 'window' ? void s.placeToolWindow('browser') : s.placeBrowser(m as BrowserPlacement))
  },
  { tool: 'files', modes: FILES_RUNGS, place: (s, m) => (m === 'window' ? s.openFilesWindow() : s.placeFiles(inApp(m))) },
  { tool: 'changes', modes: REVIEW_RUNGS.filter((m) => m !== 'window'), place: (s, m) => s.placeChanges(inApp(m), null) },
  { tool: 'terminal', modes: TERMINAL_MODES.filter((m) => m !== 'bottom'), place: (s, m) => s.placeTerminal(m) },
  { tool: 'tasks', modes: TASKS_MODES, place: (s, m) => s.placeTasks(m) },
  { tool: 'board', modes: BOARD_MODES, place: (s, m) => s.placeBoard(m) }
]

function toolName(tool: PlacedTool): string {
  if (tool === 'tasks') return getT()('chrome.palette.backgroundTasks')
  return tool === 'board' ? getT()('board.title') : RAIL_LABEL[tool]
}

export function placementRows(s: AppState): Row[] {
  if (s.view !== 'session' || !s.activeId) return []
  const t = getT()
  return PLACED.flatMap(({ tool, modes, place }) =>
    modes.map((m) => ({
      id: `place-${tool}-${m}`,
      label: t('chrome.palette.placeTool', { tool: toolName(tool), placement: PLACEMENT_LABEL[m] }),
      words: ['placement', 'move', 'open in'],
      run: () => place(s, m)
    }))
  )
}
