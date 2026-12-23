// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { TaskEndStatus } from '@shared/protocol'
import type { AcpPayload, AcpStep } from '../acp/acp-step'
import { CLIP_CHARS } from '../acp/updates'
import { toolNameOf, toolRefOf } from '../acp/tool-map'
import type { ToolContent, ToolKind } from '../acp/wire/types'
import { messageAt, textAt } from './proto'

export type StepShape = Omit<AcpStep, 'id' | 'trajectoryId' | 'parentTrajectoryId' | 'index'>

type Args = Record<string, unknown>

const DONE = 3
const CANCELED = 6
const FAILED: ReadonlySet<number> = new Set([4, 7])

const KINDS: Record<string, ToolKind> = {
  read_file: 'read',
  run_command: 'execute',
  edit_file: 'edit',
  write_file: 'edit',
  search_web: 'fetch',
  read_url_content: 'fetch'
}

const COMMAND_HEAD = /^Command exited with code (-?\d+)\.\s*(?:Command output:\n)?/

const clip = (text: string): string => (text.length > CLIP_CHARS ? `${text.slice(0, CLIP_CHARS)}\n… (clipped)` : text)
const str = (v: unknown): string => (typeof v === 'string' ? v : '')
const firstLine = (text: string): string => text.split('\n', 1)[0]?.trim() ?? ''

function argsOf(json: string): Args {
  try {
    const parsed: unknown = JSON.parse(json)
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as Args) : {}
  } catch {
    return {}
  }
}

const withCamelKeys = (args: Args): Args => ({ ...args, ...Object.fromEntries(Object.entries(args).map(([k, v]) => [k[0]?.toLowerCase() + k.slice(1), v])) })

const textContent = (text: string): ToolContent[] => (text ? [{ type: 'content', content: { type: 'text', text } }] : [])

function contentOf(name: string, args: Args, output: string): Pick<AcpPayload, 'content' | 'rawOutput'> {
  const path = str(args.Path)
  if (name === 'write_file' && path) return { content: [{ type: 'diff', path, oldText: null, newText: str(args.Content) }] }
  if (name === 'edit_file' && path && typeof args.Target === 'string') return { content: [{ type: 'diff', path, oldText: args.Target, newText: str(args.Replacement) }] }
  const head = name === 'run_command' ? COMMAND_HEAD.exec(output) : null
  if (!head) return { content: textContent(output) }
  return { content: textContent(output.slice(head[0].length)), rawOutput: { exitCode: Number(head[1]) } }
}

export function agyStepEnd(status: number): TaskEndStatus | undefined {
  if (status === DONE) return 'completed'
  if (status === CANCELED) return 'stopped'
  return FAILED.has(status) ? 'failed' : undefined
}

function statusOf(status: number): AcpStep['status'] {
  if (status === DONE) return 'DONE'
  if (FAILED.has(status)) return 'ERROR'
  return status === CANCELED ? 'CANCELED' : 'ACTIVE'
}

export function toolStep(payload: Uint8Array, status: number, errorDetails: Uint8Array | null): StepShape | undefined {
  const call = messageAt(payload, [5, 4])
  const name = textAt(call, [2])
  if (!name) return undefined
  const args = argsOf(textAt(call, [3]))
  const output = clip(textAt(payload, [140, 2, 1]))
  const stepStatus = statusOf(status)
  const path = str(args.Path)
  const acp: AcpPayload = {
    toolCallId: textAt(call, [1]),
    kind: KINDS[name] ?? 'other',
    title: name,
    name: toolNameOf(name, args),
    rawInput: withCamelKeys(args),
    locations: path ? [{ path }] : [],
    status: stepStatus === 'DONE' ? 'completed' : 'failed',
    ...contentOf(name, args, output)
  }
  const error = stepStatus === 'ERROR' ? firstLine(textAt(errorDetails ?? undefined, [2]) || output) || 'failed' : undefined
  return { type: 'TOOL_CALL', source: 'MODEL', target: 'TARGET_ENVIRONMENT', status: stepStatus, tool: toolRefOf(acp, {}), acp, ...(error ? { error } : {}) }
}
