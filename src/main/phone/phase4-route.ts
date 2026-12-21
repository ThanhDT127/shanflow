// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PermissionMode, Session, ThinkingMode } from '@shared/protocol'
import { CallError, desktopOnly, MAX_ID } from './call-error'
import type { PhoneCallHost, PhoneHandlers } from './rpc-router'
import type { PhoneSession, PhoneWorkspace, SessionChoice, SessionChoices } from './wire'
import { fold } from '@shared/fold'

export type Phase4Call = 'searchSessions' | 'sessionChoices' | 'setSessionChoice'

const PHASE4 = new Set<string>(['searchSessions', 'sessionChoices', 'setSessionChoice'])
const CHOICE_KEYS = ['model', 'effort', 'mode'] as const

export type Picks = { model?: string; effort?: ThinkingMode; mode?: PermissionMode }

export function checkPicks(p: Picks, c: SessionChoices): void {
  if (p.model !== undefined && !c.models.some((m) => m.id === p.model)) throw new CallError('bad-args', 'model')
  if (p.effort !== undefined && !c.efforts.some((e) => e.id === p.effort)) throw new CallError('bad-args', 'effort')
  if (p.mode === undefined) return
  const mode = c.modes.find((m) => m.id === p.mode)
  if (!mode) throw new CallError('bad-args', 'mode')
  if (!mode.phoneMay) throw desktopOnly('this mode is set on the computer')
}

export function picksOf(v: unknown): Picks {
  const o = (v ?? {}) as Record<string, unknown>
  const picks: Picks = {}
  for (const k of CHOICE_KEYS) {
    const x = o[k]
    if (x === undefined) continue
    if (typeof x !== 'string' || !x || x.length > MAX_ID) throw new CallError('bad-args', k)
    Object.assign(picks, { [k]: x })
  }
  return picks
}

function oneChoice(v: unknown): SessionChoice {
  const picks = picksOf(v)
  if (Object.keys(picks).length !== 1 || Object.keys(v as object).length !== 1) throw new CallError('bad-args', 'choice')
  return picks as SessionChoice
}
const MAX_QUERY = 200
const MAX_HITS = 50

export const isPhase4 = (call: string): call is Phase4Call => PHASE4.has(call)


export interface Phase4Deps {
  handlers: () => PhoneHandlers
  rows: (sessions: Session[]) => Promise<PhoneSession[]>
  session: (args: unknown[], i: number) => Promise<Session>
  shared: (projectId: string) => boolean
}

export class Phase4Route {
  public constructor(private readonly d: Phase4Deps) {}

  public call(call: Phase4Call, args: unknown[], host: PhoneCallHost): Promise<unknown> {
    switch (call) {
      case 'searchSessions':
        return this.search(args[0])
      case 'sessionChoices':
        return this.d.session(args, 0).then((s) => this.d.handlers().getSessionChoices(s.id))
      case 'setSessionChoice':
        return this.set(args, host)
    }
  }

  private async set(args: unknown[], host: PhoneCallHost): Promise<{ appliesNextTurn?: boolean }> {
    const s = await this.d.session(args, 0)
    const choice = oneChoice(args[1])
    checkPicks(choice, await this.d.handlers().getSessionChoices(s.id))
    return this.d.handlers().setSessionChoice(s.id, choice, host.phone ?? '')
  }

  public async workspaces(): Promise<PhoneWorkspace[]> {
    const h = this.d.handlers()
    const [list, projects, sessions] = await Promise.all([h.getWorkspaces(), h.listProjects(), h.listSessions()])
    const waiting = new Set(sessions.filter((s) => !s.archived && s.status.startsWith('awaiting')).map((s) => s.projectId))
    return list.flatMap((w, order) => {
      const projectIds = projects.filter((p) => p.workspaceId === w.id && this.d.shared(p.id)).map((p) => p.id)
      if (!projectIds.length) return []
      return [{ id: w.id, name: w.name, order, projectIds, ...(projectIds.some((id) => waiting.has(id)) ? { waiting: true } : {}) }]
    })
  }

  private async search(query: unknown): Promise<PhoneSession[]> {
    if (typeof query !== 'string' || query.length > MAX_QUERY) throw new CallError('bad-args', 'query')
    const words = fold(query).split(/\s+/).filter(Boolean)
    if (!words.length) return []
    const h = this.d.handlers()
    const [sessions, projects] = await Promise.all([h.listSessions(), h.listProjects()])
    const names = new Map(projects.map((p) => [p.id, fold(p.name)]))
    const hits = sessions
      .filter((s) => !s.archived && this.d.shared(s.projectId))
      .filter((s) => {
        const text = `${fold(s.title)} ${names.get(s.projectId) ?? ''}`
        return words.every((w) => text.includes(w))
      })
      .sort((a, b) => b.lastActiveAt - a.lastActiveAt)
      .slice(0, MAX_HITS)
    return this.d.rows(hits)
  }
}
