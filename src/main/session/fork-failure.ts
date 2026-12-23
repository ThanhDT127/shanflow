// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export type ForkStage = 'check' | 'gate' | 'carry' | 'copy' | 'name'

export interface ForkProgress {
  stage: ForkStage
}

export class ForkRefused extends Error {
  public constructor(
    message: string,
    public readonly code: string
  ) {
    super(message)
    this.name = 'ForkRefused'
  }
}

const WORD = /^[A-Za-z][\w-]{1,40}$/

export function forkErrorCode(err: unknown): string {
  if (!(err instanceof Error)) return 'thrown'
  const code = (err as { code?: unknown }).code
  if (typeof code === 'string' && WORD.test(code)) return code
  return err.name !== 'Error' && WORD.test(err.name) ? err.name : 'error'
}
