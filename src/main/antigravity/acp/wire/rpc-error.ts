// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { ACP_ERROR } from './types'

export class AcpRpcError extends Error {
  public constructor(
    public readonly code: number,
    message: string,
    public readonly data?: unknown
  ) {
    super(message)
    this.name = 'AcpRpcError'
  }
}

export const ACP_LOCAL = { internal: -32603, gone: -32099, aborted: -32097, badVersion: -32096 } as const

export const codeOf = (err: unknown): string => String((err as { code?: unknown } | null)?.code ?? 'no code')
export const messageOf = (err: unknown): string => (err instanceof Error ? err.message : String(err))

export const isAuthRequired =(err: unknown): boolean => err instanceof AcpRpcError && err.code === ACP_ERROR.authRequired
export const isResourceNotFound = (err: unknown): boolean => err instanceof AcpRpcError && err.code === ACP_ERROR.resourceNotFound
