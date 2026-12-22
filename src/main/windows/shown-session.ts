// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export class ShownSession {
  private sessionId: string | null = null

  public set(sessionId: string | null): void {
    this.sessionId = sessionId
  }

  public get(): string | null {
    return this.sessionId
  }
}
