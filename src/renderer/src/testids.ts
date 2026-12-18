// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export const TEST_IDS = {
  titlebar: 'titlebar',
  sidebar: 'sidebar',
  sidebarNewSession: 'sidebar-new-session',
  sidebarSearch: 'sidebar-search',
  projectRow: 'project-row',
  sessionRow: 'session-row',
  toolRailButton: 'tool-rail-button',
  newSession: 'new-session',
  thread: 'thread',
  composerBox: 'composer-box',
  composerInput: 'composer-input',
  composerAction: 'composer-action',
  permissionCard: 'permission-card',
  computerApprovalCard: 'computer-approval-card',
  planApprovalCard: 'plan-approval-card',
  questionCard: 'question-card',
  settingsModal: 'settings-modal',
  settingsNav: 'settings-nav',
  settingsNavRow: 'settings-nav-row',
  settingsPane: 'settings-pane',
  extPane: 'ext-pane',
  extEngineTab: 'ext-engine-tab',
  extItem: 'ext-item',
  extItemMore: 'ext-item-more',
  permRule: 'perm-rule',
  commandPalette: 'command-palette',
  commandPaletteInput: 'command-palette-input',
  searchInput: 'search-input'
} as const

export type TestId = (typeof TEST_IDS)[keyof typeof TEST_IDS]
