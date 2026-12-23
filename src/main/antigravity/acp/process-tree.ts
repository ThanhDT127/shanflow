// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ProcessRow, ProcessTable } from '../../platform/process-table'

const rowKey = (row: ProcessRow): string => `${row.pid}:${row.startedAtMs}`
const floorToSecond = (ms: number): number => Math.floor(ms / 1000) * 1000

export class ProcessTree {
  private known: Promise<Set<string>> = Promise.resolve(new Set())
  private since = 0
  private readonly lent = new Map<number, number>()

  public constructor(
    private readonly table: ProcessTable,
    private readonly rootPid: number,
    private readonly now: () => number = Date.now
  ) {}

  public async descendants(): Promise<ProcessRow[]> {
    return descendantsOf(await this.table.list(), this.rootPid)
  }

  public baseline(): Promise<void> {
    const at = this.now()
    this.since = floorToSecond(at)
    const read = this.descendants().then((rows) => new Set(rows.filter((r) => r.startedAtMs < at).map(rowKey)))
    this.known = read.catch(() => new Set<string>())
    return read.then(() => undefined)
  }

  public async spareNew<T>(open: () => Promise<T>): Promise<{ value: T; release: () => void }> {
    const rows = (): Promise<ProcessRow[]> => this.descendants().catch(() => [])
    const before = new Set((await rows()).map(rowKey))
    const value = await open()
    const fresh = (await rows()).filter((r) => r.ppid === this.rootPid && !before.has(rowKey(r)))
    for (const r of fresh) this.lent.set(r.pid, (this.lent.get(r.pid) ?? 0) + 1)
    const release = (r: ProcessRow): void => {
      const n = (this.lent.get(r.pid) ?? 1) - 1
      if (n) this.lent.set(r.pid, n)
      else this.lent.delete(r.pid)
    }
    return { value, release: () => fresh.forEach(release) }
  }

  public async survivors(mcpCommands: readonly string[]): Promise<ProcessRow[]> {
    const known = await this.known
    const rows = await this.descendants()
    const spared = new Set<number>()
    for (const row of rows) {
      if (this.lent.has(row.pid) || spared.has(row.ppid) || mcpCommands.some((c) => row.command.includes(c))) spared.add(row.pid)
    }
    return rows.filter((r) => !known.has(rowKey(r)) && r.startedAtMs >= this.since && !spared.has(r.pid))
  }
}

function descendantsOf(rows: readonly ProcessRow[], rootPid: number): ProcessRow[] {
  const byParent = new Map<number, ProcessRow[]>()
  for (const row of rows) byParent.set(row.ppid, [...(byParent.get(row.ppid) ?? []), row])
  const out: ProcessRow[] = []
  const queue = [rootPid]
  for (let pid = queue.shift(); pid !== undefined; pid = queue.shift()) {
    for (const child of byParent.get(pid) ?? []) {
      out.push(child)
      queue.push(child.pid)
    }
  }
  return out
}
