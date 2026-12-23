// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BrowserProfile } from '@shared/protocol'
import type { ChromeTabs } from './chrome-tabs'
import { ChromeUnavailable } from './host-connection'

export interface SessionTabsDeps {
  profiles(sessionId: string): readonly BrowserProfile[]
  pickOf(sessionId: string): string | undefined
  keep(sessionId: string, profileId: string): void
  make(profileId: string): ChromeTabs
  left(sessionId: string): void
}

export class SessionTabs {
  private readonly made = new Map<string, ChromeTabs>()
  private readonly used = new Map<string, string>()

  public constructor(private readonly deps: SessionTabsDeps) {}

  public of(sessionId: string): ChromeTabs {
    const seat = seatOf(this.deps.profiles(sessionId), this.deps.pickOf(sessionId))
    if (seat.at !== 'use') throw new ChromeUnavailable()
    const { profile } = seat
    if (this.deps.pickOf(sessionId) !== profile.id) this.deps.keep(sessionId, profile.id)
    const was = this.used.get(sessionId)
    if (was !== undefined && was !== profile.id) this.leave(sessionId, was)
    this.used.set(sessionId, profile.id)
    return this.tabsOf(profile.id)
  }

  public release(sessionId: string): void {
    for (const tabs of this.made.values()) tabs.release(sessionId)
  }

  public stopped(sessionId: string): void {
    for (const tabs of this.made.values()) tabs.stopped(sessionId)
  }

  private leave(sessionId: string, profileId: string): void {
    this.tabsOf(profileId).stopped(sessionId)
    this.deps.left(sessionId)
  }

  private tabsOf(profileId: string): ChromeTabs {
    const tabs = this.made.get(profileId) ?? this.deps.make(profileId)
    this.made.set(profileId, tabs)
    return tabs
  }
}

export type Seat = { at: 'use' | 'missing'; profile: BrowserProfile } | { at: 'pick' | 'none' }

export function seatOf(on: readonly BrowserProfile[], pick: string | undefined): Seat {
  const profile = on.find((p) => p.id === pick) ?? (pick === undefined && on.length === 1 ? on[0] : undefined)
  if (profile) return { at: profile.connected ? 'use' : 'missing', profile }
  return { at: on.length ? 'pick' : 'none' }
}
