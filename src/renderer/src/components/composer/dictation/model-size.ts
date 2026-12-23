// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export const megabytes = (bytes: number): number => Math.round(bytes / 1e6)
export const modelSize = (bytes: number): string => `${megabytes(bytes)}\u00a0MB`
