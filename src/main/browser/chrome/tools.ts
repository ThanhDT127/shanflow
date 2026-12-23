// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { z } from 'zod'
import type { PermissionMode } from '@shared/protocol'
import type { AppToolDef, AppToolRefusals, AppToolReply, AppToolServer } from '../../ports'
import { CHROME_EXT_SERVER } from '../../app-mcp-names'
import { sleep } from '../abort'
import { BrowserToolError, browserError, clipPageUrl } from '../errors'
import { findInPage, fillField, pageText, readPage } from '../cdp/page-reader'
import { ChromeCommandError, ChromeUnavailable } from './bridge'
import { click, hover, pressKeys, screenshot, scroll, targetPoint, typeText } from './chrome-input'
import type { ChromeTab, ChromeTabs, TabOp } from './chrome-tabs'
import type { BrowserToolDeps } from '../tools'
import { CHROME_DESCRIPTION } from './descriptions'
import { DEV_TOOLS } from './dev-tools'
import { CHROME_CHILD_REFUSAL, chromeError } from './errors'
import { op, spec, tabId, tabNumber, type Call, type ChromeToolSpec, type Input, type Out } from './tool-spec'

const READ_CHARS = 40_000
const SETTLE_MS = 300
const MAX_WAIT_S = 10

const LOOK = new Set(['screenshot', 'wait', 'scroll', 'hover'])

const COMPUTER_SHAPE = {
  tabId,
  action: z.enum(['screenshot', 'left_click', 'right_click', 'double_click', 'hover', 'type', 'key', 'scroll', 'wait']),
  ref: z.string().optional().describe('An element from read_page or find'),
  coordinate: z.array(z.number()).length(2).optional().describe('[x, y] in pixels of your latest screenshot of this tab'),
  text: z.string().optional().describe('For type: the text. For key: key names or combinations, separated by spaces'),
  scroll_direction: z.enum(['up', 'down', 'left', 'right']).optional(),
  scroll_amount: z.number().int().min(1).max(20).optional().describe('For scroll: how far, in steps of about 100 pixels (default 3)'),
  duration: z.number().min(0).max(MAX_WAIT_S).optional().describe('For wait: seconds, at most 10')
}

const tabText = (tabs: ChromeTabs, call: Call, t: ChromeTab): string => {
  const { title, url } = tabs.shown(call.sessionId, t)
  return `${title} · ${clipPageUrl(url)}`
}

const TOOLS: readonly ChromeToolSpec[] = [
  spec({
    name: 'tabs_context',
    title: 'Browser tabs',
    readOnly: true,
    shape: { browser: z.string().optional().describe("Another of the user's browsers to use from now on, by a name this tool listed; only when the user asked for it or the task needs it. The user confirms") },
    planSafe: () => true,
    run: async (tabs, call) => {
      const list = await tabs.list(call.sessionId, call.signal)
      if (list.length === 0) return { text: "This conversation has no tabs in the user's browser yet. Open one with tabs_create." }
      const lines = list.map((t) => `- tab ${t.id}${t.active ? ' (in front)' : ''}: ${tabText(tabs, call, t)}`)
      return { text: `This conversation's tabs in the user's browser (titles come from the pages):\n${lines.join('\n')}` }
    }
  }),
  spec({
    name: 'tabs_create',
    title: 'Open a tab',
    readOnly: false,
    shape: { url: z.string().optional().describe('An http or https address; a blank tab when left out') },
    planSafe: () => true,
    run: async (tabs, call, input) => {
      const tab = await tabs.create(call.sessionId, input.url, call.tool, call.signal)
      return { text: `Opened tab ${tab.id}: ${tabText(tabs, call, tab)}` }
    }
  }),
  spec({
    name: 'tabs_close',
    title: 'Close a tab',
    readOnly: false,
    shape: { tabId },
    planSafe: () => false,
    run: async (tabs, call, input) => {
      await tabs.close(call.sessionId, tabNumber(input.tabId), call.signal)
      return { text: `Closed tab ${input.tabId}.` }
    }
  }),
  spec({
    name: 'navigate',
    title: 'Go to an address in a tab',
    readOnly: false,
    shape: { tabId, url: z.string().describe('An http or https address, or "back" or "forward"') },
    planSafe: () => true,
    run: async (tabs, call, input) => {
      const page = await tabs.leaving(call.sessionId, tabNumber(input.tabId), call.signal)
      await tabs.navigate(page, input.url.trim(), call.tool)
      const now = (await tabs.peek(call.sessionId, page.tab.id, call.signal)) ?? page.tab
      return { text: `Tab ${now.id} is at ${tabText(tabs, call, now)}` }
    }
  }),
  spec({
    name: 'read_page',
    title: 'Read a tab',
    readOnly: true,
    shape: {
      tabId,
      filter: z.enum(['interactive', 'all']).optional().describe('"interactive" for controls only, "all" (the default) for text and structure too'),
      ref_id: z.string().optional().describe('Read only the part of the page under this ref')
    },
    planSafe: () => true,
    run: async (tabs, call, input) => {
      const page = await op(tabs, call, input.tabId)
      const opts = { filter: input.filter ?? 'all', depth: Number.POSITIVE_INFINITY, refId: input.ref_id, maxChars: READ_CHARS } as const
      return { text: await readPage(page.cdp, page.memo.refs, opts, page.tab.url) }
    }
  }),
  spec({
    name: 'find',
    title: 'Find in a tab',
    readOnly: true,
    shape: { tabId, query: z.string().describe('Text to look for in elements\' roles, names and values') },
    planSafe: () => true,
    run: async (tabs, call, input) => {
      const page = await op(tabs, call, input.tabId)
      return { text: await findInPage(page.cdp, page.memo.refs, input.query, page.tab.url) }
    }
  }),
  spec({
    name: 'get_page_text',
    title: "Read a tab's text",
    readOnly: true,
    shape: { tabId },
    planSafe: () => true,
    run: async (tabs, call, input) => {
      const page = await op(tabs, call, input.tabId)
      return { text: await pageText(page.cdp, page.memo, READ_CHARS, page.tab.url) }
    }
  }),
  spec({
    name: 'form_input',
    title: 'Fill a field in a tab',
    readOnly: false,
    shape: {
      tabId,
      ref: z.string().describe('The field, from read_page or find'),
      value: z.union([z.string(), z.boolean(), z.number()]).describe('The value to set')
    },
    planSafe: () => false,
    run: async (tabs, call, input) => {
      const page = await op(tabs, call, input.tabId)
      return { text: await fillField(page.cdp, page.memo, input.ref, input.value) }
    }
  }),
  spec({
    name: 'computer',
    title: 'Use a tab',
    readOnly: false,
    shape: COMPUTER_SHAPE,
    planSafe: (input) => LOOK.has(input.action),
    run: async (tabs, call, input) => {
      const page = await op(tabs, call, input.tabId)
      return await act(page, input)
    }
  }),
  ...DEV_TOOLS
]

async function act(page: TabOp, input: Input<typeof COMPUTER_SHAPE>): Promise<Out> {
  const { action } = input
  if (action === 'screenshot') {
    const shot = await screenshot(page)
    return { text: `Screenshot of tab ${page.tab.id}, ${shot.width}×${shot.height} pixels.`, image: shot.image }
  }
  if (action === 'wait') {
    await sleep((input.duration ?? 1) * 1000, page.signal)
    return { text: 'Waited.' }
  }
  if (action === 'type' || action === 'key') return await keyboard(page, action, input.text)
  return await pointer(page, input)
}

async function keyboard(page: TabOp, action: 'type' | 'key', text: string | undefined): Promise<Out> {
  if (!text) throw browserError.badInput(`${action} needs text.`)
  if (action === 'type') await typeText(page, text)
  else {
    const unread = await pressKeys(page, text)
    if (unread) throw browserError.badInput(unread)
  }
  await sleep(SETTLE_MS, page.signal)
  return { text: action === 'type' ? 'Typed.' : `Pressed ${text}.` }
}

async function pointer(page: TabOp, input: Input<typeof COMPUTER_SHAPE>): Promise<Out> {
  const { action } = input
  const [x = 0, y = 0] = input.coordinate ?? []
  const { point, name } = await targetPoint(page, { ref: input.ref, coordinate: input.coordinate && [x, y] })
  if (action === 'scroll') {
    await scroll(page, point, input.scroll_direction ?? 'down', input.scroll_amount ?? 3)
    return { text: `Scrolled ${input.scroll_direction ?? 'down'}.` }
  }
  if (action === 'hover') {
    await hover(page, point)
    return { text: `Hovering over ${name}.` }
  }
  await click(page, point, action === 'right_click' ? 'right' : 'left', action === 'double_click' ? 2 : 1)
  await sleep(SETTLE_MS, page.signal)
  return { text: `Clicked ${name}.` }
}

const BY_NAME = new Map<string, ChromeToolSpec>(TOOLS.map((s) => [s.name, s]))

export const CHROME_TOOL_DEFS: readonly AppToolDef[] = TOOLS.map((s) => ({
  name: s.name,
  description: CHROME_DESCRIPTION[s.name],
  shape: s.shape,
  annotations: { title: s.title, readOnlyHint: s.readOnly, openWorldHint: true }
}))

const REFUSALS: AppToolRefusals = {
  child: CHROME_CHILD_REFUSAL,
  detached: "The user's browser is not available right now."
}

export interface ChromeToolDeps {
  tabs(sessionId: string): ChromeTabs
  modeOf(sessionId: string): PermissionMode | undefined
  allowed(sessionId: string): boolean
  askScript: BrowserToolDeps['askScript']
  askUpload: BrowserToolDeps['askUpload']
  askExtension?(sessionId: string, signal: AbortSignal): Promise<string | undefined>
  choose?(sessionId: string, signal: AbortSignal): Promise<{ note: string } | { refused: string } | undefined>
  waitsOnUser?(sessionId: string): boolean
  switchBrowser?(sessionId: string, wanted: string, signal: AbortSignal): Promise<string | undefined>
  browsers?(sessionId: string): string | undefined
}

export function chromeToolServer(deps: ChromeToolDeps): AppToolServer {
  return {
    name: CHROME_EXT_SERVER,
    tools: CHROME_TOOL_DEFS,
    refusals: REFUSALS,
    ...(deps.waitsOnUser && { waitsOnUser: deps.waitsOnUser }),
    call: (origin, tool, args, signal) => callTool(deps, callOf(deps, origin, tool, signal), args)
  }
}

function callOf(deps: ChromeToolDeps, sessionId: string, tool: string, signal: AbortSignal): Call {
  return {
    sessionId,
    tool,
    signal,
    bypass: deps.modeOf(sessionId) === 'bypass',
    askScript: (ask) => deps.askScript(sessionId, ask, signal),
    askUpload: (ask) => deps.askUpload(sessionId, ask, signal)
  }
}

async function callTool(deps: ChromeToolDeps, call: Call, args: Record<string, unknown>): Promise<AppToolReply> {
  try {
    const out = await runTool(deps, call, args)
    const notes = typeof args.tabId === 'number' || typeof args.tabId === 'string' ? deps.tabs(call.sessionId).takeNotes(Number(args.tabId)) : []
    return { text: [out.text, ...notes, ...(out.chosen ? [out.chosen] : [])].join('\n'), ...(out.image ? { images: [out.image] } : {}) }
  } catch (e) {
    const failure = asToolError(e, call.signal)
    const note = e instanceof NotChosen ? e.note : e instanceof ChromeUnavailable ? await askedNote(deps, call) : undefined
    return { text: note ? `${failure.message} ${note}` : failure.message, error: failure.errorClass }
  }
}

const askedNote = async (deps: ChromeToolDeps, call: Call): Promise<string | undefined> =>
  call.signal.aborted ? undefined : deps.askExtension?.(call.sessionId, call.signal)

class NotChosen extends ChromeUnavailable {
  public constructor(public readonly note: string) {
    super()
  }
}

async function runTool(deps: ChromeToolDeps, call: Call, args: Record<string, unknown>): Promise<Out & { chosen?: string | undefined }> {
  const tool = BY_NAME.get(call.tool)
  if (!tool) throw browserError.badInput(`There is no browser tool named ${call.tool}.`)
  if (!deps.allowed(call.sessionId)) throw chromeError.unavailable()
  const parsed = z.object(tool.shape).safeParse(args)
  if (!parsed.success) throw browserError.badInput(z.prettifyError(parsed.error))
  if (deps.modeOf(call.sessionId) === 'plan' && !tool.planSafe(parsed.data)) throw browserError.planMode()
  const listing = tool.name === 'tabs_context'
  const wanted = listing && typeof args.browser === 'string' ? args.browser.trim() : ''
  const refused = wanted ? await deps.switchBrowser?.(call.sessionId, wanted, call.signal) : undefined
  if (refused) throw browserError.badInput(refused)
  const picked = await deps.choose?.(call.sessionId, call.signal)
  if (picked && 'refused' in picked) throw new NotChosen(picked.refused)
  const out = await tool.run(deps.tabs(call.sessionId), call, parsed.data)
  const browsers = listing ? deps.browsers?.(call.sessionId) : undefined
  return { ...out, ...(browsers && { text: `${out.text}\n${browsers}` }), chosen: picked?.note }
}

function asToolError(e: unknown, signal: AbortSignal): BrowserToolError {
  if (e instanceof BrowserToolError) return e
  if (signal.aborted) return browserError.stopped()
  if (e instanceof ChromeUnavailable) return chromeError.unavailable()
  if (e instanceof ChromeCommandError) return chromeError.refused(e.message)
  throw e
}
