// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentQuestion } from '@shared/protocol'
import type { QuestionAnchor, StartTurnParams } from '../../ports'
import type { ElicitationRequest, ElicitationResult } from './wire/types'

type AskUserInput = NonNullable<StartTurnParams['askUserInput']>

export interface Field {
  key: string
  question: AgentQuestion
  values?: Record<string, string>
  otherKey?: string
}

interface Choice {
  options: AgentQuestion['options']
  values?: Record<string, string>
  multi: boolean
}

interface Prop {
  key: string
  title: string
  choice: Choice | undefined
  other: boolean
}

const FREE_KEY = 'answer'
const OTHER_WORD = /(^|[^a-z])other([^a-z]|$)/i

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown): string => (typeof v === 'string' ? v : '')

function titledChoice(list: unknown, multi: boolean): Choice | undefined {
  if (!Array.isArray(list)) return undefined
  const opts = list.filter(isRecord).filter((o) => typeof o.const === 'string')
  const options = opts.map((o) => {
    const description = text(o.description)
    return { label: text(o.title) || text(o.const), ...(description ? { description } : {}) }
  })
  return { options, values: Object.fromEntries(opts.map((o, i) => [options[i]!.label, text(o.const)])), multi }
}

function choiceOf(spec: Record<string, unknown>): Choice | undefined {
  const multi = spec.type === 'array'
  const src = multi ? (isRecord(spec.items) ? spec.items : {}) : spec
  if (Array.isArray(src.enum)) return { options: src.enum.map((label) => ({ label: String(label) })), multi }
  return titledChoice(src.oneOf ?? src.anyOf, multi)
}

function propOf(key: string, schema: unknown): Prop {
  const spec = isRecord(schema) ? schema : {}
  const title = text(spec.title)
  const choice = choiceOf(spec)
  const words = (s: string): string => s.replace(/([a-z])([A-Z])/g, '$1 $2')
  const other = !choice && (spec.type ?? 'string') === 'string' && (OTHER_WORD.test(words(key)) || OTHER_WORD.test(title))
  return { key, title, choice, other }
}

function otherOwners(props: Prop[]): Map<Prop, Prop> {
  const owners = new Map<Prop, Prop>()
  props.forEach((p, i) => {
    if (!p.other) return
    const before = props.slice(0, i).reverse().find((q) => q.choice)
    const owner = before ?? props.slice(i + 1).find((q) => q.choice)
    if (owner && ![...owners.values()].includes(owner)) owners.set(p, owner)
  })
  return owners
}

function questionOf(p: Prop, message: string, place: 'only' | 'first' | 'rest'): AgentQuestion {
  const name = p.title || p.key
  const question = place === 'only' ? message : place === 'first' ? `${message}\n${name}` : name
  return { header: place === 'only' ? '' : p.title, question, options: p.choice?.options ?? [], multiSelect: !!p.choice?.multi, allowOther: true }
}

export function fieldsOf(req: Pick<ElicitationRequest, 'message' | 'requestedSchema'>): Field[] {
  const schema = isRecord(req.requestedSchema) ? req.requestedSchema : {}
  const props = (isRecord(schema.properties) ? Object.entries(schema.properties) : []).map(([key, spec]) => propOf(key, spec))
  if (!props.length) return [{ key: FREE_KEY, question: questionOf({ key: FREE_KEY, title: '', choice: undefined, other: false }, req.message, 'only') }]
  const owners = otherOwners(props)
  const asked = props.filter((p) => !owners.has(p))
  const otherOf = (p: Prop): string | undefined => [...owners].find(([, owner]) => owner === p)?.[0].key
  return asked.map((p, i) => {
    const otherKey = otherOf(p)
    return {
      key: p.key,
      question: questionOf(p, req.message, asked.length === 1 ? 'only' : i === 0 ? 'first' : 'rest'),
      ...(p.choice?.values ? { values: p.choice.values } : {}),
      ...(otherKey ? { otherKey } : {})
    }
  })
}

export function contentOf(fields: Field[], answers: string[][]): Record<string, string | string[]> {
  const content: Record<string, string | string[]> = {}
  fields.forEach((f, i) => {
    const picked = answers[i] ?? []
    const labels = new Set(f.question.options.map((o) => o.label))
    const chosen = picked.filter((a) => labels.has(a)).map((a) => f.values?.[a] ?? a)
    const typed = picked.filter((a) => !labels.has(a)).join('\n')
    if (f.otherKey && typed) content[f.otherKey] = typed
    const own = f.otherKey || !typed ? chosen : [...chosen, typed]
    if (f.question.multiSelect) content[f.key] = own
    else if (own.length) content[f.key] = own.join('\n')
  })
  return content
}

export interface ElicitationDeps {
  askUserInput: AskUserInput | undefined
  signal: AbortSignal
  anchor: QuestionAnchor
  id: string
}

export async function answerElicitation(req: ElicitationRequest, deps: ElicitationDeps): Promise<ElicitationResult> {
  if (!deps.askUserInput) return { action: 'decline' }
  const fields = fieldsOf(req)
  const answers = await deps.askUserInput(
    fields.map((f) => f.question),
    questionToolUseId(deps.id),
    deps.signal,
    deps.anchor
  )
  if (!answers || deps.signal.aborted) return { action: 'cancel' }
  return { action: 'accept', content: contentOf(fields, answers) }
}

export const questionToolUseId = (requestId: number | string): string => `q:${requestId}`
