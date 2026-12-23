// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AgentReport } from '../ports'
import type { AgentGroup } from './background-agents'
import type { RunCore } from './run-hosts'
import type { RunParts } from './run-parts'
import type { ServerNotification } from './server/protocol/ServerNotification'
import { threadIdOf, type ThreadListener } from './thread-router'
import { UnreadReports } from './unread-reports'

export interface TurnAgentsHooks {
  listener: ThreadListener
  silence(): void
}

type AgentParts = Pick<RunParts, 'frames' | 'subAgents' | 'stopper' | 'requests' | 'keepChanges'>

export class TurnAgents implements AgentGroup {
  public readonly sessionId: string
  private readonly unread = new UnreadReports()
  private turnOver = false
  private release: (() => void) | undefined

  public constructor(
    private readonly core: RunCore,
    private readonly parts: () => AgentParts,
    private readonly hooks: TurnAgentsHooks
  ) {
    this.sessionId = core.sessionId
  }

  public get working(): boolean {
    return this.release !== undefined
  }

  public observe(n: ServerNotification): void {
    if (threadIdOf(n) === this.core.threadId()) this.unread.rootFrame(n)
  }

  public landed(report: AgentReport): void {
    this.unread.add(report)
  }

  public reported(report: AgentReport): void {
    const threadId = this.core.threadId()
    if (this.turnOver && threadId !== undefined) this.core.deps.registry.report(threadId, report, (r) => this.tell(r))
    else this.unread.add(report)
  }

  public turnEnded(completed: boolean): void {
    this.turnOver = true
    if (completed && this.count()) this.goOn()
    else this.parts().subAgents.settleStopped()
  }

  public tellUnread(): void {
    for (const report of this.unread.take()) this.tell(report)
  }

  public ended(): void {
    const { release } = this
    if (!release) return
    this.release = undefined
    this.parts().subAgents.settleStopped()
    this.close()
    this.parts().keepChanges()
    release()
    if (!this.core.flags().silent) this.core.params.backgroundAgents?.ended()
  }

  public close(): void {
    if (this.working) return
    this.parts().requests.cancelAll('finish')
    this.parts().subAgents.dispose()
  }

  public count(): number {
    return this.parts().frames.workingAgents().length
  }

  public has(taskId: string): boolean {
    return this.parts().frames.runThreads().includes(taskId)
  }

  public stop(taskId: string): Promise<void> {
    return this.parts().subAgents.stop(taskId)
  }

  public stopAll(): Promise<void> {
    return this.parts().stopper.stopChildren() ?? Promise.resolve()
  }

  public drop(): void {
    this.hooks.silence()
    void this.stopAll().then(() => this.ended())
  }

  private goOn(): void {
    const { router, registry } = this.core.deps
    this.parts().subAgents.handOff()
    const detach = this.parts().frames.workingAgents().map((threadId) => router.attach(threadId, this.hooks.listener))
    const letGo = registry.agents.hold(this)
    this.release = () => {
      for (const off of detach) off()
      letGo()
    }
  }

  private tell(report: AgentReport): void {
    this.core.params.backgroundAgents?.report(report)
  }
}
