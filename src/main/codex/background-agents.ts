// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export interface AgentGroup {
  readonly sessionId: string
  count(): number
  has(taskId: string): boolean
  stop(taskId: string): Promise<void>
  stopAll(): Promise<void>
  drop(): void
}

export class BackgroundAgents {
  private readonly groups = new Set<AgentGroup>()

  public constructor(private readonly onSettle: () => void) {}

  public hold(group: AgentGroup): () => void {
    this.groups.add(group)
    return () => {
      if (this.groups.delete(group)) this.onSettle()
    }
  }

  public count(sessionId?: string): number {
    return this.of(sessionId).reduce((sum, group) => sum + group.count(), 0)
  }

  public stop(sessionId: string, taskId: string): Promise<undefined> | false {
    const group = this.of(sessionId).find((g) => g.has(taskId))
    return group !== undefined && group.stop(taskId).then(() => undefined)
  }

  public async stopAll(sessionId: string): Promise<void> {
    await Promise.all(this.of(sessionId).map((g) => g.stopAll()))
  }

  public drop(sessionId: string): void {
    for (const group of this.of(sessionId)) {
      this.groups.delete(group)
      group.drop()
    }
  }

  private of(sessionId?: string): AgentGroup[] {
    return [...this.groups].filter((g) => sessionId === undefined || g.sessionId === sessionId)
  }
}
