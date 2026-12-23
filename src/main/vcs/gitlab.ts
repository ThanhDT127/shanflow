// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { execFile } from 'child_process'
import { promisify } from 'util'
import type { PrDraft, PrParticipant } from '@shared/protocol'
import { parseRemoteUrl } from './push/remote-url'
import { toolEnv } from './push/net-env'
import { cached } from './push/gh'

const exec = promisify(execFile)
const glab = async (args: string[], cwd?: string) =>
  exec('glab', args, { cwd, env: { ...(await toolEnv()), NO_COLOR: '1' }, timeout: 60_000, maxBuffer: 32 * 1024 * 1024 })

export async function isGitLabRemote(cwd: string): Promise<boolean> {
  try {
    const { stdout } = await exec('git', ['remote', 'get-url', 'origin'], { cwd })
    return /gitlab/i.test(parseRemoteUrl(stdout).host ?? '')
  } catch {
    return false
  }
}

export const glabInstalled = (): Promise<boolean> =>
  cached('glab-installed', () =>
    glab(['--version']).then(
      () => true,
      () => false
    )
  )

export function mrCreateArgs(draft: PrDraft): string[] {
  const title = draft.title.trim()
  const args = title ? ['mr', 'create', '--title', title, '--description', draft.body] : ['mr', 'create', '--fill']
  const base = draft.base?.trim()
  if (base) args.push('--target-branch', base)
  if (draft.draft) args.push('--draft')
  for (const name of draft.reviewers ?? []) args.push('--reviewer', name)
  for (const name of draft.assignees ?? []) args.push('--assignee', name)
  return [...args, '--yes']
}

export async function createMr(cwd: string, draft: PrDraft): Promise<string> {
  const { stdout, stderr } = await glab(mrCreateArgs(draft), cwd)
  return `${stdout}\n${stderr}`
}

interface GlabMember {
  username?: unknown
  name?: unknown
}

export function parseMrParticipants(stdout: string): PrParticipant[] {
  const raw: unknown = JSON.parse(stdout)
  if (!Array.isArray(raw)) return []
  return (raw as GlabMember[]).flatMap((u) => {
    if (typeof u?.username !== 'string') return []
    const participant: PrParticipant = { login: u.username }
    if (typeof u.name === 'string' && u.name) participant.name = u.name
    return [participant]
  })
}

export async function listMrParticipants(cwd: string): Promise<PrParticipant[]> {
  try {
    const { stdout } = await glab(['api', '--paginate', 'projects/:fullpath/members/all'], cwd)
    return parseMrParticipants(stdout)
  } catch {
    return []
  }
}
