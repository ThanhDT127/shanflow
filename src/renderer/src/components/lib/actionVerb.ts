// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ActionCard, ActionKind } from '@shared/protocol'
import type { MessageKey } from '@shared/i18n'
import { AGY_PLAN_HANDBACK_TOOL, AGY_PLAN_HANDOFF_TOOL, chromeToolName, classify } from '@shared/tool-kind'
import type { ThreadItem } from '../../store/types'
import { leafName } from './uniqueSuffix'
import { getT } from '../../i18n'

type ActionItem = Extract<ThreadItem, { role: 'action' }>

const DONE: Partial<Record<ActionKind, MessageKey>> = {
  read: 'chrome.verb.read',
  search: 'chrome.verb.searched',
  edit: 'chrome.verb.edited',
  write: 'chrome.verb.wrote',
  web: 'chrome.verb.fetched',
  task: 'chrome.verb.subAgent',
  skill: 'chrome.verb.skill',
  message: 'chrome.verb.message'
}

const DOING: Partial<Record<ActionKind, MessageKey>> = {
  read: 'chrome.verb.reading',
  search: 'chrome.verb.searching',
  edit: 'chrome.verb.editing',
  write: 'chrome.verb.writing',
  bash: 'chrome.verb.running',
  web: 'chrome.verb.fetching',
  task: 'chrome.verb.delegating',
  skill: 'chrome.verb.running',
  message: 'chrome.verb.messaging'
}

export const verb = (kind: ActionKind): string => getT()(DONE[kind] ?? 'chrome.verb.ran')

export const gerund = (kind: ActionKind): string => getT()(DOING[kind] ?? 'chrome.verb.workingOn')

export function target(card: ActionCard): string {
  if (card.tool === 'TaskOutput' && !card.subtitle) return getT()('thread.action.checkedBgCommand')
  if (
    card.kind === 'bash' ||
    card.kind === 'skill' ||
    card.kind === 'task' ||
    card.kind === 'message' ||
    card.kind === 'other'
  )
    return STOP_TOOLS.has(card.tool ?? '') ? card.subtitle.replace(/^stop /, '') : card.subtitle
  if (card.kind === 'web') {
    try {
      return new URL(card.subtitle).hostname || card.subtitle
    } catch {
      return card.subtitle
    }
  }
  if (card.kind === 'search') return searchTarget(card)
  return leafName(card.subtitle)
}

const STOP_TOOLS = new Set(['TaskStop', 'KillBash', 'KillShell'])

const GREP_IN = '" in '

function searchTarget(card: ActionCard): string {
  const s = card.subtitle
  if (card.tool === 'Glob') return s.split('/').pop() || s
  const cut = s.lastIndexOf(GREP_IN) + GREP_IN.length
  return cut < GREP_IN.length ? s : s.slice(0, cut) + leafName(s.slice(cut))
}

type VerbKeys = { doing: MessageKey; done: MessageKey }
const pair = (doing: MessageKey, done: MessageKey): VerbKeys => ({ doing, done })
const STOPPING = pair('chrome.verb.stopping', 'chrome.verb.stopped')
const READING = pair('chrome.verb.reading', 'chrome.verb.read')
const TRIGGERING = pair('chrome.verb.triggering', 'chrome.verb.triggered')

const TOOL_VERBS: Record<string, VerbKeys> = {
  WebSearch: pair('chrome.verb.searching', 'chrome.verb.searched'),
  ToolSearch: pair('chrome.verb.loading', 'chrome.verb.loaded'),
  Monitor: pair('chrome.verb.watching', 'chrome.verb.watched'),
  Workflow: pair('chrome.verb.runningWorkflow', 'chrome.verb.ranWorkflow'),
  ImageGeneration: pair('chrome.verb.generatingImage', 'chrome.verb.generatedImage'),
  TaskStop: STOPPING,
  KillBash: STOPPING,
  KillShell: STOPPING,
  BashOutput: READING,
  TaskOutput: READING,
  Artifact: pair('chrome.verb.publishing', 'chrome.verb.published'),
  ScheduleWakeup: pair('chrome.verb.scheduling', 'chrome.verb.scheduled'),
  CronCreate: pair('chrome.verb.scheduling', 'chrome.verb.cronAdd'),
  CronDelete: pair('chrome.verb.cancelling', 'chrome.verb.cronRemove'),
  CronList: pair('chrome.verb.listing', 'chrome.verb.listed'),
  ReportFindings: pair('chrome.verb.reporting', 'chrome.verb.reported'),
  RefreshMcpTools: pair('chrome.verb.refreshing', 'chrome.verb.refreshedMcp'),
  PushNotification: TRIGGERING,
  RemoteTrigger: TRIGGERING,
  DesignSync: pair('chrome.verb.syncing', 'chrome.verb.synced'),
  [AGY_PLAN_HANDOFF_TOOL]: pair('chrome.verb.handingPlan', 'chrome.verb.handedPlan'),
  [AGY_PLAN_HANDBACK_TOOL]: pair('chrome.verb.handingBack', 'chrome.verb.handedBack')
}

const NAME_VERBS: Record<string, VerbKeys> = {
  Question: pair('chrome.verb.asking', 'chrome.verb.asked'),
  'Plan mode': pair('chrome.verb.entering', 'chrome.verb.entered'),
  Plan: pair('chrome.verb.proposing', 'chrome.verb.proposed')
}

const YOUR_BROWSER = 'Your browser'
const toolNamed = (card: ActionCard): boolean => card.name === 'Browser' || (card.name !== YOUR_BROWSER && chromeToolName(card.tool) !== undefined)

export function verbsForCard(card: ActionCard): { doing: string; done: string } {
  const byTool = card.tool ? TOOL_VERBS[card.tool] : undefined
  if (!byTool && toolNamed(card)) return { doing: card.name, done: card.name }
  if (!byTool && card.name === YOUR_BROWSER) {
    const name = getT()('chrome.row.yourBrowser')
    return { doing: name, done: name }
  }
  const keys = byTool ?? NAME_VERBS[card.name]
  if (!keys) return { doing: gerund(card.kind), done: verb(card.kind) }
  const t = getT()
  return { doing: t(keys.doing), done: t(keys.done) }
}

export function toolDoing(toolName: string): string {
  const doing = TOOL_VERBS[toolName]?.doing
  return doing ? getT()(doing) : gerund(classify(toolName))
}

export function progressPhrase(card: ActionCard, max = 42): string {
  const t = target(card)
  const short = t.length > max ? t.slice(0, max - 1) + '…' : t
  return `${verbsForCard(card).doing} ${short}`.trim()
}

export const WIDE_PHRASE = 200

export function clip(s: string, n = 48): string {
  return s.length > n ? s.slice(0, n - 1) + '…' : s
}

function bashObject(title: string): string {
  const stripped = title.replace(/^(?:run(?:ning|s)?|ran)\b[\s:]*/i, '').trim()
  return stripped || title
}

const FILE_KINDS = new Set<ActionKind>(['read', 'edit', 'write'])

export function narrateAction(item: ActionItem): string {
  const { card } = item
  if (card.kind === 'bash') {
    const title = (item.summaryText ?? card.subtitle ?? '').trim()
    return title ? getT()('chrome.verb.runningObject', { object: clip(bashObject(title)) }) : getT()('chrome.verb.runningEllipsis')
  }
  const doing = verbsForCard(card).doing
  if (card.kind === 'task') {
    const name = target(card).trim()
    return name ? `${doing} ${clip(name)}…` : `${doing}…`
  }
  const obj = target(card).trim()
  return obj ? `${doing} ${clip(obj)}` : `${doing}…`
}

export function liveVerb(items: ThreadItem[] | undefined): string | null {
  if (!items) return null
  const running: ActionItem[] = []
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i]
    if (!it) continue
    if (it.role === 'user') break
    if (it.role === 'action' && it.card.status === 'running' && !it.card.parentId) running.push(it)
  }
  if (running.length === 0) return null
  if (running.length >= 2) {
    const kind = running[0]!.card.kind
    const oneKind = running.every((r) => r.card.kind === kind)
    if (oneKind && FILE_KINDS.has(kind)) return getT()('chrome.verb.manyFiles', { verb: gerund(kind), count: running.length })
  }
  return narrateAction(running[0]!)
}
