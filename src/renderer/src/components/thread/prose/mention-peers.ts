// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { messagingProjectScope, type ProjectLink, type Session } from '@shared/protocol'

interface Roster {
  sessions: Session[]
  projectLinks: ProjectLink[]
}
type Peers = Map<string, string>

function peersIn({ sessions, projectLinks }: Roster, sid: string): Peers {
  const peers: Peers = new Map()
  const me = sessions.find((s) => s.id === sid)
  if (!me) return peers
  const scope = messagingProjectScope(projectLinks, me.projectId)
  const seen = new Set<string>()
  for (const s of sessions) {
    if (s.id === me.id || s.archived || !scope.has(s.projectId)) continue
    const key = s.title.toLowerCase()
    if (seen.has(key)) peers.delete(key)
    else peers.set(key, s.id)
    seen.add(key)
  }
  return peers
}

const samePeers = (a: Peers, b: Peers): boolean => a.size === b.size && [...a].every(([name, id]) => b.get(name) === id)

const latest = new Map<string, Roster & { peers: Peers }>()

export function mentionPeers({ sessions, projectLinks }: Roster, sid: string): Peers {
  const last = latest.get(sid)
  if (last?.sessions === sessions && last.projectLinks === projectLinks) return last.peers
  const fresh = peersIn({ sessions, projectLinks }, sid)
  const peers = last && samePeers(last.peers, fresh) ? last.peers : fresh
  latest.set(sid, { sessions, projectLinks, peers })
  return peers
}
