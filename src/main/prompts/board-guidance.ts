// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import boardYaml from './board-guidance.yaml'
import { definePromptFile } from './loader'

const P = definePromptFile(boardYaml, 'board-guidance')

export const CLAUDE_BOARD_GUIDANCE = P.render('board', { tools: 'the `mcp__shanflow-board` tools' })

export const CODEX_BOARD_GUIDANCE = `${P.render('board', { tools: 'the `mcp__shanflow_board` tools' })}
The board tools are called by name, never searched for: call them directly, without searching \`ALL_TOOLS\` first, e.g. \`await tools.mcp__shanflow_board__board_list({})\` in \`exec\`.`

export const AGY_BOARD_GUIDANCE = P.render('board', { tools: "the shanflow-board server's tools" })
