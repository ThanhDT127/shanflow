// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export function sdkErrorCode(e: unknown): string {
  const { errorCode, errorClass, name } = Object(e) as { errorCode?: unknown; errorClass?: unknown; name?: unknown }
  return String(errorCode ?? errorClass ?? name ?? 'unknown')
}
