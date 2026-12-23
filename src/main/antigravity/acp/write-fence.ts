// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { resolve } from 'node:path'
import type { AcpPayload } from './acp-step'
import type { AgyProfile } from './agy-profile'
import { writerPath } from '../../allowed-root'
import { ReadFence, localPath } from './read-fence'
import { kindOf, mcpRefOf, PATH_KEYS, toolRefOf } from './tool-map'

const DELEGATION = new Set(['run_workflow', 'invoke_subagent', 'swarm', 'define_subagent', 'send_message'])
const BRANCH = /^[a-zA-Z0-9_][a-zA-Z0-9_./-]*$/

export class WriteFence extends ReadFence {
  public constructor(private readonly cwd: string, names: AgyProfile['toolNames'], home: string, private readonly bypass: boolean) {
    super([cwd], names, home)
  }

  public override allows(call: AcpPayload): boolean {
    if (mcpRefOf(call) || DELEGATION.has(call.name ?? '')) return false
    const kind = kindOf(call, this.toolNames)
    const raw = (call.rawInput ?? {}) as Record<string, unknown>
    const cwd = raw.Cwd ?? raw.cwd ?? raw.working_directory ?? '.'
    if (typeof cwd !== 'string' || !writerPath(this.cwd, localPath(cwd))) return false
    if (kind !== 'edit') return super.allows(call)
    const from = resolve(this.cwd, localPath(cwd))
    const paths = [
      ...PATH_KEYS.map((key) => raw[key]).filter((p) => p !== undefined),
      ...call.locations.map((l) => l.path),
      ...call.content.flatMap((c) => c.type === 'diff' ? [c.path] : [])
    ]
    return paths.length > 0 && paths.every((p) => typeof p === 'string' && writerPath(this.cwd, localPath(p), from))
  }

  protected override command(call: AcpPayload, cwd: string): boolean {
    if (this.bypass || super.command(call, cwd)) return true
    const line = toolRefOf(call, this.toolNames).args.command_line
    return typeof line === 'string' && this.git(line.trim(), cwd)
  }

  private git(line: string, cwd: string): boolean {
    if (/[;&|<>$`\\\r\n%]/.test(line)) return false
    const [git, cmd, ...args] = line.split(/\s+/)
    if (git !== 'git') return false
    if (cmd === 'switch' || cmd === 'checkout') return args.length === 2 && args[0] === (cmd === 'switch' ? '-c' : '-b') && BRANCH.test(args[1]!)
    if (cmd === 'worktree') return this.worktree(args, cwd)
    if (cmd === 'commit') {
      const match = /^git\s+commit\s+-m\s+(?:"[^"]+"|'[^']+'|[\w.-]+)(?:\s+--\s+(.+))?$/.exec(line)
      return !!match && (!match[1] || match[1].split(/\s+/).every((p) => this.path(p, cwd)))
    }
    if (args[0] === '--') args.shift()
    return cmd === 'add' && args.length > 0 && args.every((p) => this.path(p, cwd))
  }

  private worktree(args: string[], cwd: string): boolean {
    if (args.shift() !== 'add') return false
    if (args[0] === '-b' && BRANCH.test(args[1] ?? '')) args.splice(0, 2)
    return !!args[0] && this.path(args[0], cwd) && (args.length === 1 || (args.length === 2 && BRANCH.test(args[1]!)))
  }

  private path(p: string, cwd: string): boolean {
    return /^[\w./][\w./-]*$/.test(p) && writerPath(this.cwd, p, cwd)
  }
}
