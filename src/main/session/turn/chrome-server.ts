// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BrowserProfile, PermissionMode } from '@shared/protocol'
import { profilesOn, usesChrome } from '@shared/browser-levels'
import type { AppToolServer, Ports } from '../../ports'
import { CHROME_EXT_SERVER } from '../../app-mcp-names'
import { ChromeTabs } from '../../browser/chrome/chrome-tabs'
import { chromeToolServer } from '../../browser/chrome/tools'
import { SessionTabs, seatOf } from '../../browser/chrome/session-tabs'
import { opensSites } from '../../browser/site-access'
import { scriptCard, siteCard, uploadCard, type SessionOf } from './browser-cards'
import { extensionCard, type SessionSeat } from './extension-card'
import { profileRequests } from './profile-request'
import type { TurnConfigResolver } from './turn-config'
import type { TurnSeams } from './turn-seams'

export function chromeServer(
  seams: Pick<TurnSeams, 'gates'> & Partial<Pick<TurnSeams, 'events' | 'emit'>>,
  ports: Pick<Ports, 'sessionStore' | 'projectStore'> & Partial<Pick<Ports, 'chromeExtension' | 'settings'>>,
  config: Pick<TurnConfigResolver, 'onClaudeInChrome'>,
  sessions: { titleOf(id: string): string; modeOf(id: string): PermissionMode | undefined }
): AppToolServer | undefined {
  const ext = ports.chromeExtension
  const { events } = seams
  if (!ext || !events) return undefined
  const sessionOf: SessionOf = (id) => ports.sessionStore.getSession(id)
  const { gates } = seams
  const pickOf = (id: string): string | undefined => sessionOf(id)?.options?.browserProfile
  const profiles = (id: string): readonly BrowserProfile[] => profilesOn(ports.projectStore.getProject(sessionOf(id)?.projectId ?? ''), ext.status().profiles)
  const keep = (id: string, browserProfile: string): void => {
    const s = sessionOf(id)
    if (!s) return
    ports.sessionStore.upsertSession({ ...s, options: { ...s.options, browserProfile } })
    seams.emit?.({ type: 'sessions.refreshed' })
  }
  const seat: SessionSeat = {
    now: (id) => seatOf(profiles(id), pickOf(id)),
    take: (id, profileId) => {
      const profile = profiles(id).find((p) => p.id === profileId)
      if (!profile) return undefined
      keep(id, profileId)
      ext.picked(profileId)
      return profile
    }
  }
  const profileOf = (id: string): string | undefined => {
    const now = seat.now(id)
    return now.at === 'use' && ext.status().profiles.length > 1 ? now.profile.label : undefined
  }
  const askSite = siteCard(gates, sessionOf, CHROME_EXT_SERVER, profileOf)
  const tabs = new SessionTabs({
    profiles,
    pickOf,
    keep,
    make: (profile) => new ChromeTabs({ link: ext.link(profile), askSite, titleOf: sessions.titleOf, opensSites: (id) => opensSites(sessions.modeOf(id)) }),
    left: (id) => gates.cardGrants?.revokeServer(id, CHROME_EXT_SERVER)
  })
  events.on('turnEnded', (id) => tabs.release(id))
  events.on('stopRequested', (id) => tabs.stopped(id))
  events.on('sessionStatus', (id, status) => {
    if (status === 'idle' || status === 'stopped' || status === 'error') tabs.release(id)
  })
  events.on('agentEvent', (e) => {
    const s = e.type === 'turn.started' ? sessionOf(e.sessionId) : undefined
    if (s && config.onClaudeInChrome(s)) tabs.stopped(s.id)
  })
  const allowed = (id: string): boolean => {
    const s = sessionOf(id)
    return !!s && usesChrome(ports.projectStore.getProject(s.projectId), ports.settings?.getSettings() ?? {})
  }
  return chromeToolServer({
    tabs: (id) => tabs.of(id),
    modeOf: sessions.modeOf,
    allowed,
    askScript: scriptCard(gates, sessionOf, CHROME_EXT_SERVER),
    askUpload: uploadCard(gates, sessionOf, CHROME_EXT_SERVER),
    ...extensionCard(gates, ext, events, seat),
    ...profileRequests(gates, sessionOf, seat, { known: () => ext.status().profiles, on: profiles })
  })
}
