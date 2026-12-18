// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type {
  AgentEvent,
  GateAnswer,
  HistoryItem,
  PermissionDecision,
  PermissionRequest,
  PlanDecision,
  Project,
  SendReceipt,
  Session
} from '@shared/protocol'
import { fromUtf8, utf8 } from './bytes'

export const PROTO = 1
export const OLDEST_PROTO = 1
export const MIN_DESKTOP_VERSION = '0.13.0'

export type ByeReason = 'removed' | 'disabled' | 'replaced' | 'pair-closed' | 'code-used'

export interface Hello {
  t: 'hello'
  proto: number
  app: string
  caps: string[]
  host?: { name: string }
  vapid?: string
}

export interface Req {
  t: 'req'
  id: number
  call: string
  args: unknown[]
}

export type ErrCode =
  | 'unsupported'
  | 'bad-args'
  | 'not-paired'
  | 'code-wrong'
  | 'code-expired'
  | 'code-used'
  | 'pair-closed'
  | 'not-found'
  | 'failed'
  | 'disconnected'
  | 'timeout'

export type Res = { t: 'res'; id: number; ok: unknown } | { t: 'res'; id: number; err: { code: ErrCode; message: string } }

export type Evt = { t: 'evt'; e: AgentEvent } | { t: 'evt'; batch: AgentEvent[] }

export interface Resync {
  t: 'resync'
  sessionId?: string
}

export interface Bye {
  t: 'bye'
  reason: ByeReason
}

export type Message = Hello | Req | Res | Evt | Resync | Bye

export type PhoneSession = Session & { statusAt?: number; turnStartedAt?: number | undefined }

export interface DecidedCard {
  request: PermissionRequest
  answer: GateAnswer
  at: number
}

export interface HistoryReply {
  items: HistoryItem[]
  more: boolean
  decided: DecidedCard[]
  sent: string[]
}

export type PhoneDecision = Extract<PermissionDecision, 'allow-once' | 'allow-turn' | 'allow-session' | 'deny'>
export const PHONE_DECISIONS: readonly PhoneDecision[] = ['allow-once', 'allow-turn', 'allow-session', 'deny']

export interface PushSubscriptionData {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

export interface PhoneCalls {
  listProjects: { args: []; result: Project[] }
  listSessions: { args: []; result: PhoneSession[] }
  listRunning: { args: []; result: string[] }
  history: { args: [sessionId: string, opts: { before?: string; limit: number }]; result: HistoryReply }
  sendPrompt: {
    args: [sessionId: string, prompt: string, params: { clientMsgId: string; steer?: boolean }]
    result: SendReceipt
  }
  interrupt: { args: [sessionId: string]; result: void }
  answerPermission: { args: [requestId: string, decision: PhoneDecision]; result: void }
  answerPlanDecision: { args: [requestId: string, decision: PlanDecision]; result: void }
  answerQuestion: { args: [requestId: string, answers: string[][] | null, sessionId: string]; result: void }
  setQueuePaused: { args: [sessionId: string, paused: boolean]; result: void }
  subscribe: { args: [sessionId: string]; result: void }
  unsubscribe: { args: [sessionId: string]; result: void }
  pair: { args: [code: string, deviceName: string]; result: { deviceId: string } }
  forget: { args: []; result: void }
  setPush: { args: [subscription: PushSubscriptionData | null]; result: void }
  setAlerts: { args: [mode: 'full' | 'plain']; result: void }
}

export type CallName = keyof PhoneCalls
export const CALLS: readonly CallName[] = [
  'listProjects',
  'listSessions',
  'listRunning',
  'history',
  'sendPrompt',
  'interrupt',
  'answerPermission',
  'answerPlanDecision',
  'answerQuestion',
  'setQueuePaused',
  'subscribe',
  'unsubscribe',
  'pair',
  'forget',
  'setPush',
  'setAlerts'
]

export const encodeMessage = (m: Message): Uint8Array => utf8(JSON.stringify(m))

export function decodeMessage(b: Uint8Array): Message | null {
  const v = JSON.parse(fromUtf8(b)) as Record<string, unknown>
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('message is not an object')
  switch (v.t) {
    case 'hello':
      if (typeof v.proto !== 'number' || typeof v.app !== 'string' || !isStrings(v.caps)) throw new Error('bad hello')
      return v as unknown as Hello
    case 'req':
      if (typeof v.id !== 'number' || typeof v.call !== 'string' || !Array.isArray(v.args)) throw new Error('bad req')
      return v as unknown as Req
    case 'res':
      if (typeof v.id !== 'number' || (!('ok' in v) && !isErr(v.err))) throw new Error('bad res')
      return v as unknown as Res
    case 'evt':
      if (!isEvent(v.e) && !(Array.isArray(v.batch) && v.batch.every(isEvent))) throw new Error('bad evt')
      return v as unknown as Evt
    case 'resync':
      return { t: 'resync', ...(typeof v.sessionId === 'string' ? { sessionId: v.sessionId } : {}) }
    case 'bye':
      if (typeof v.reason !== 'string') throw new Error('bad bye')
      return v as unknown as Bye
    default:
      return null
  }
}

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === 'string')
const isErr = (v: unknown): boolean =>
  !!v && typeof v === 'object' && typeof (v as { code?: unknown }).code === 'string'
const isEvent = (v: unknown): boolean => !!v && typeof v === 'object' && typeof (v as { type?: unknown }).type === 'string'
