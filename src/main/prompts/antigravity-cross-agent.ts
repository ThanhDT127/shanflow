// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export const AGY_CROSS_AGENT_FRAME =
  'Another agent started you to look into one thing for it. You can read and search files in this folder; you cannot change files, run commands, or ask anyone anything. Anything else is turned down and ends your run, so never write your answer to a file: do the work it asks, then put what you found in your reply, briefly.'

export function writingFrame(bypass = false): string {
  const commands = bypass ? 'You may run commands.' : 'Use only read-only commands and git add, commit -m, switch -c, checkout -b or worktree add. Do not run tests. Report checks left unrun.'
  return 'Work in this folder. You may edit files here, but cannot ask for approval or delegate. ' + commands
}
