// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { z } from 'zod'
import type { AppToolDef } from '../../ports'

const NUMBER = z.number().int().describe('The item number, e.g. 12 for #12')

const OUTPUT = z
  .union([
    z.object({ kind: z.literal('file'), path: z.string().describe('Path in the project') }),
    z.object({ kind: z.literal('commit'), sha: z.string(), subject: z.string().optional() }),
    z.object({ kind: z.literal('branch'), name: z.string() }),
    z.object({ kind: z.literal('build'), name: z.string(), version: z.string().optional(), path: z.string().optional() }),
    z.object({ kind: z.literal('tests'), passed: z.number().int(), failed: z.number().int(), source: z.string().optional().describe('The suite or command') }),
    z.object({ kind: z.literal('text'), text: z.string().describe('A short note') })
  ])
  .describe('One thing the stage produced')

export const LIST_SHAPE = {
  stage: z.string().optional().describe('Stage name or id'),
  status: z.enum(['todo', 'in_progress', 'blocked', 'in_review']).optional(),
  type: z.string().optional().describe('Item type name or id'),
  session: z.string().optional().describe('Only items this session holds: its name or id'),
  waiting_for_review: z.boolean().optional().describe('Only items waiting for review'),
  mine: z.boolean().optional().describe('Only items you hold')
}

export const READ_SHAPE = { number: NUMBER }

export const CREATE_SHAPE = {
  title: z.string().describe('At most 200 characters'),
  type: z.string().optional().describe('Item type name or id; the first type when left out'),
  description: z.string().optional()
}

export const UPDATE_SHAPE = {
  number: NUMBER,
  op: z.enum(['take', 'give_up', 'status', 'note', 'skip']),
  status: z.enum(['todo', 'in_progress', 'blocked']).optional().describe('For status'),
  reason: z.string().optional().describe('For status blocked, and for skip'),
  outputs: z.array(OUTPUT).optional().describe('For note: added to the current stage'),
  stage: z.string().optional().describe('For skip: the stage name or id')
}

export const FINISH_SHAPE = { number: NUMBER, outputs: z.array(OUTPUT).describe('What the stage produced, at least one') }

export const REVIEW_SHAPE = {
  number: NUMBER,
  verdict: z.enum(['approve', 'send_back']),
  comment: z.string().optional().describe('Required to send back: what should change')
}

export const OPEN_SHAPE = { number: NUMBER.optional().describe('Show this item; left out, the board') }

export const BOARD_TOOLS: readonly AppToolDef[] = [
  {
    name: 'board_list',
    description:
      "List this project's board items in priority order: number, type, stage, status, holder and title. Filters combine. At most 100 per call, with the total.",
    shape: LIST_SHAPE,
    annotations: { title: 'List board items', readOnlyHint: true, openWorldHint: false }
  },
  {
    name: 'board_read',
    description:
      "Read one board item: its description, each stage's notes (outputs, skips, sent-back comments, who finished and approved), holder, links and last 20 history lines.",
    shape: READ_SHAPE,
    annotations: { title: 'Read board item', readOnlyHint: true, openWorldHint: false }
  },
  {
    name: 'board_create',
    description: "Add an item to the board. It starts in its type's first stage, To do.",
    shape: CREATE_SHAPE,
    annotations: { title: 'Add board item', openWorldHint: false }
  },
  {
    name: 'board_update',
    description:
      'Change one item. op: take (you hold it), give_up, status (blocked needs a reason), note (add outputs to the current stage), skip (a stage, with a reason).',
    shape: UPDATE_SHAPE,
    annotations: { title: 'Update board item', openWorldHint: false }
  },
  {
    name: 'board_finish',
    description:
      "Finish the item's current stage with its outputs. With review on, it then waits for review; otherwise it moves to the next stage.",
    shape: FINISH_SHAPE,
    annotations: { title: 'Finish board stage', openWorldHint: false }
  },
  {
    name: 'board_review',
    description: "Approve the stage waiting for review, or send it back with a comment. Only the stage's reviewer can, never on a stage you finished.",
    shape: REVIEW_SHAPE,
    annotations: { title: 'Review board stage', openWorldHint: false }
  },
  {
    name: 'board_open',
    description: 'Show the board, or one item in it, to the user: when there is something for them to see or decide.',
    shape: OPEN_SHAPE,
    annotations: { title: 'Open board', openWorldHint: false }
  }
]
