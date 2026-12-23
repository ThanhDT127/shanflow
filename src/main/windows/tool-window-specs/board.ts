// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { SHARED_TOOL_WINDOW_COMMANDS, TOOL_WINDOW_PAGE, type ToolWindowSpec } from './spec'

export const boardWindowSpec: ToolWindowSpec = {
  tool: 'board',
  scopeKind: 'project',
  page: TOOL_WINDOW_PAGE,
  width: 1200,
  height: 760,
  commands: [
    ...SHARED_TOOL_WINDOW_COMMANDS,
    'boardGet',
    'boardHistory',
    'boardApply',
    'boardOutputs',
    'boardNamed',
    'showBoardOutput',
    'listProjects',
    'listSessions',
    'openFileViewer'
  ],
  acceptsPtyInput: false
}
