// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { RequestsHome } from '@shared/protocol'
import { gitRead } from '../vcs/push/net-env'
import { parseRemoteUrl } from '../vcs/push/remote-url'

const SSH_ALIAS_OF = /^(?:ssh\.)?((?:github|gitlab)\.com)(?![\w.])/

export function homeOfRemote(remote: string): RequestsHome | null {
  const { host, path } = parseRemoteUrl(remote)
  const repo = path.replace(/^\/+|\/+$/g, '').replace(/\.git$/, '')
  if (!host || !repo) return null
  const site = `https://${SSH_ALIAS_OF.exec(host)?.[1] ?? host}/${repo}`
  if (/gitlab/i.test(host)) return { host: 'gitlab', url: `${site}/-/merge_requests` }
  return /github/i.test(host) ? { host: 'github', url: `${site}/pulls` } : null
}

export async function requestsHomeOf(cwd: string): Promise<RequestsHome | null> {
  const remote = await gitRead(cwd, ['remote', 'get-url', 'origin'])
  return remote ? homeOfRemote(remote) : null
}
