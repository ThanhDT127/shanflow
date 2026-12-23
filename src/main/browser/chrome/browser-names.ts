// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { EXTENSION_BROWSERS, type ActionCard, type AgentEvent, type BrowserProfile, type HistoryItem, type HistoryPage, type ProfileMark } from '@shared/protocol'
import { isExtensionMiss } from '@shared/extension-miss'
import { profilesOn } from '@shared/browser-levels'
import type { ChromeExtension, ProjectStore, SessionStore } from '../../ports'
import { isChromeExtTool, isChromeTool } from '../tool-rows'
import { seatOf } from './session-tabs'

type Sessions = Pick<SessionStore, 'getSession' | 'upsertSession'>
type Name = string | undefined

export class ExtensionBrowserNames {
  public constructor(
    private readonly ext: Pick<ChromeExtension, 'status'> | undefined,
    private readonly sessions: Sessions,
    private readonly projects: Pick<ProjectStore, 'getProject'>
  ) {}

  public event(event: AgentEvent): AgentEvent {
    const tool = event.type === 'action.started' ? event.action.tool : undefined
    if (!this.ext || event.type !== 'action.started' || !tool || !isChromeTool(tool)) return event
    const { profiles } = this.ext.status()
    const session = this.sessions.getSession(event.sessionId)
    const seat = session && seatOf(profilesOn(this.projects.getProject(session.projectId), profiles), session.options?.browserProfile)
    const here = seat?.at === 'use' ? seat.profile : undefined
    if (isChromeExtTool(tool) && here && session) this.mark(session, here, event.action.id)
    const action = this.named(event.action, here && nameOf(here, profiles))
    return action === event.action ? event : { ...event, action }
  }

  public page(sessionId: string, page: HistoryPage): HistoryPage {
    if (!this.ext) return page
    const { extBrowser, extProfiles = [] } = this.sessions.getSession(sessionId) ?? {}
    const { profiles } = this.ext.status()
    const inPage = new Set(page.items.map((it) => (it.kind === 'action' ? it.card.id : undefined)))
    const firstAt = page.items.map(timeOf).find((at) => at !== undefined)
    let now = extProfiles.findLast((m) => (firstAt === undefined ? !inPage.has(m.call) : m.at <= firstAt)) ?? (extBrowser ? undefined : extProfiles[0])
    const items = page.items.map((it) => {
      const at = timeOf(it)
      now = extProfiles.findLast((m) => (it.kind === 'action' && m.call === it.card.id) || (at !== undefined && m.at <= at)) ?? now
      if (it.kind !== 'action' || isExtensionMiss(it.card, it.output)) return it
      const card = this.named(it.card, now ? markName(now, profiles) : extBrowser)
      return card === it.card ? it : { ...it, card }
    })
    return items.every((it, i) => it === page.items[i]) ? page : { ...page, items }
  }

  private named(card: ActionCard, name: Name): ActionCard {
    if (!card.tool || !isChromeTool(card.tool)) return card
    const shown = isChromeExtTool(card.tool) ? name : this.ext?.status().known ? 'Claude in Chrome' : undefined
    return shown && shown !== card.name ? { ...card, name: shown } : card
  }

  private mark(session: NonNullable<ReturnType<Sessions['getSession']>>, { id, browser }: BrowserProfile, call: string): void {
    const marks = session.extProfiles ?? []
    if (marks.at(-1)?.profile === id) return
    this.sessions.upsertSession({ ...session, extProfiles: [...marks, { profile: id, call, at: Date.now(), ...(browser && { browser }) }] })
  }
}

const timeOf = (it: HistoryItem): number | undefined => ('at' in it ? it.at : undefined)

function nameOf(profile: BrowserProfile, all: readonly BrowserProfile[]): Name {
  return all.length > 1 ? profile.label : EXTENSION_BROWSERS.find((b) => b === profile.browser)
}

function markName(mark: ProfileMark, all: readonly BrowserProfile[]): Name {
  const profile = all.find((p) => p.id === mark.profile)
  return profile ? nameOf(profile, all) : mark.browser
}
