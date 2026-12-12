// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { basename } from 'path'
import type { Project } from '@shared/protocol'
import type { Ports } from '../ports'
import { nativePath, pathKey, samePath } from '../platform/path-key'

type SyncPorts = Pick<Ports, 'worktreeMetaStore' | 'worktreeGit' | 'changes' | 'folders'>

type DiskWorktree = { path: string; branch: string | null; prunable?: true }

async function onDisk(ports: SyncPorts, project: Project): Promise<{ linked: DiskWorktree[]; outside: DiskWorktree[] } | undefined> {
  let disk: DiskWorktree[]
  try {
    disk = await ports.worktreeGit.list(project.path)
  } catch {
    return undefined
  }
  const [main, ...rest] = disk.map((w) => ({ ...w, path: nativePath(w.path) }))
  const linked = rest.filter((w) => !w.prunable)
  return { linked, outside: main && samePath(main.path, project.path) ? linked : [] }
}

export async function reconcileWithGit(ports: SyncPorts, project: Project): Promise<boolean | undefined> {
  const disk = await onDisk(ports, project)
  if (!disk) return undefined
  const metas = ports.worktreeMetaStore
  const branches = new Map(disk.linked.map((w) => [pathKey(w.path), w.branch]))
  for (const meta of metas.listWorktreeMeta(project.id)) {
    const key = pathKey(meta.path)
    const branch = branches.get(key)
    if (!branches.has(key)) {
      await ports.folders?.worktreeRemoved(project.id, meta.path)
      metas.deleteWorktreeMeta(meta.path)
    } else if (branch && branch !== meta.branch) metas.upsertWorktreeMeta({ ...meta, branch })
  }
  const joined = disk.outside.filter((w) => !metas.getWorktreeMeta(w.path))
  if (!joined.length) return false
  const base = (await ports.changes.gitBranch(project.path).catch(() => null)) ?? ''
  for (const w of joined) {
    metas.upsertWorktreeMeta({
      projectId: project.id,
      path: w.path,
      name: basename(w.path),
      branch: w.branch ?? '',
      base,
      createdBranch: false,
      createdAt: Date.now(),
      outside: true
    })
  }
  return true
}
