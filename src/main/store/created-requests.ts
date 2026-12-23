// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { CreatedRequest } from '@shared/protocol'
import { atomicWriteSync, loadJsonFileSync } from '../platform/atomic-write'

export interface StoredRequest extends CreatedRequest {
  since?: number | undefined
}

export class CreatedRequestsStore {
  public constructor(private readonly file: string) {}

  public load(): StoredRequest[] {
    const loaded = loadJsonFileSync<StoredRequest[]>(this.file)
    return loaded.present && Array.isArray(loaded.value) ? loaded.value : []
  }

  public save(requests: readonly StoredRequest[]): void {
    atomicWriteSync(this.file, JSON.stringify(requests))
  }
}
