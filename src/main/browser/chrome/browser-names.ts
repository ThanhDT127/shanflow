// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ActionCard, AgentEvent, ExtensionBrowser, HistoryItem, HistoryPage } from '@shared/protocol'
import { isExtensionMiss } from '@shared/extension-miss'
import type { ChromeExtension, SessionStore } from '../../ports'
import { isChromeExtTool } from '../tool-rows'

type Sessions = Pick<SessionStore, 'getSession' | 'upsertSession'>

export function noteExtensionBrowser(ext: Pick<ChromeExtension, 'status'>, sessions: Sessions, sessionId: string): void {
  const { browser } = ext.status()
  const session = sessions.getSession(sessionId)
  if (!browser || !session || session.extBrowser === browser) return
  sessions.upsertSession({ ...session, extBrowser: browser })
}

const named = (card: ActionCard, browser: ExtensionBrowser | undefined): ActionCard =>
  browser && card.tool && isChromeExtTool(card.tool) ? { ...card, name: browser } : card

export class ExtensionBrowserNames {
  public constructor(
    private readonly ext: Pick<ChromeExtension, 'status'> | undefined,
    private readonly sessions: Pick<SessionStore, 'getSession'>
  ) {}

  public event(event: AgentEvent): AgentEvent {
    if (event.type !== 'action.started' || !this.ext) return event
    const { connected, browser } = this.ext.status()
    const action = named(event.action, connected ? browser : undefined)
    return action === event.action ? event : { ...event, action }
  }

  public page(sessionId: string, page: HistoryPage): HistoryPage {
    const browser = this.sessions.getSession(sessionId)?.extBrowser
    return browser ? { ...page, items: page.items.map((it) => this.item(it, browser)) } : page
  }

  private item(it: HistoryItem, browser: ExtensionBrowser): HistoryItem {
    if (it.kind !== 'action' || isExtensionMiss(it.card, it.output)) return it
    const card = named(it.card, browser)
    return card === it.card ? it : { ...it, card }
  }
}
