// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { realpathSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import type { AcpPayload } from './acp-step'
import type { AgyProfile } from './agy-profile'
import { readOnlyCommand } from './read-only-command'
import { kindOf, toolRefOf } from './tool-map'

export class ReadFence {
  private readonly roots: string[]

  public constructor(
    folders: readonly string[],
    protected readonly toolNames: AgyProfile['toolNames'],
    private readonly home: string
  ) {
    this.roots = folders.filter(Boolean).map(real)
  }

  public allows(call: AcpPayload): boolean {
    const kind = kindOf(call, this.toolNames)
    if (kind === 'execute') {
      const raw = (call.rawInput ?? {}) as Record<string, unknown>
      const cwd = raw.Cwd ?? raw.cwd ?? raw.working_directory ?? '.'
      if (typeof cwd !== 'string' || !this.inside(cwd)) return false
      const dir = placed(localPath(cwd), this.roots[0] ?? '', this.home)
      return this.command(call, dir)
    }
    const paths = [this.pathOf(call), ...call.locations.map((l) => l.path)].filter(Boolean)
    return (kind === 'read' || kind === 'search') && paths.length > 0 && paths.every((p) => this.inside(p))
  }

  public pathOf(call: AcpPayload): string {
    const { args } = toolRefOf(call, this.toolNames)
    const path = args.file_path ?? args.directory_path
    return typeof path === 'string' ? path : ''
  }

  protected command(call: AcpPayload, cwd: string): boolean {
    const line = toolRefOf(call, this.toolNames).args.command_line
    return typeof line === 'string' && readOnlyCommand(line, (p) => this.inside(p, cwd))
  }

  private inside(path: string, cwd = this.roots[0] ?? ''): boolean {
    const at = placed(localPath(path), cwd, this.home)
    return this.roots.some((r) => within(r, at))
  }
}

export function localPath(path: string, platform: NodeJS.Platform = process.platform): string {
  let p = path
  if (/^file:\/\//i.test(p)) {
    try {
      p = decodeURIComponent(new URL(p).pathname)
    } catch {
      return path
    }
  }
  return platform === 'win32' ? p.replace(/^[\\/](?=[A-Za-z]:)/, '') : p
}

function placed(path: string, cwd: string, home: string): string {
  return real(resolve(cwd, path.replace(/^~(?=[\\/]|$)/, home)))
}

function real(path: string): string {
  try {
    return realpathSync(path)
  } catch {
    const parent = dirname(path)
    return parent === path ? path : join(real(parent), basename(path))
  }
}

function within(root: string, path: string): boolean {
  const rel = relative(root, resolve(path))
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))
}
