// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PhoneSharing } from '@shared/protocol'
import { atomicWriteSync, loadJsonFileSync } from '../platform/atomic-write'
import { equalBytes, fromBase64Url, toBase64Url, type PushSubscriptionData } from './wire'
import { randomBytes } from './wire/relay-auth'

export interface DeviceRecord {
  id: string
  name: string
  staticKey: string
  pairedAt: number
  lastSeenAt: number
  push?: PushSubscriptionData
  alerts: 'full' | 'plain'
  lang?: string
}

interface StoredState {
  enabled: boolean
  devices: DeviceRecord[]
  sharing: PhoneSharing
}

const ALL: PhoneSharing = { mode: 'all', projects: [] }

export class DeviceStore {
  private state: StoredState

  public constructor(
    private readonly file: string,
    private readonly now: () => number = Date.now
  ) {
    const loaded = loadJsonFileSync<StoredState>(file)
    this.state = loaded.present
      ? { enabled: loaded.value.enabled === true, devices: loaded.value.devices ?? [], sharing: loaded.value.sharing ?? ALL }
      : { enabled: false, devices: [], sharing: ALL }
  }

  public get enabled(): boolean {
    return this.state.enabled
  }

  public setEnabled(on: boolean): void {
    this.state.enabled = on
    this.save()
  }

  public get sharing(): PhoneSharing {
    return this.state.sharing
  }

  public setSharing(sharing: PhoneSharing): void {
    this.state.sharing = sharing
    this.save()
  }

  public shares(projectId: string): boolean {
    return this.state.sharing.mode === 'all' || this.state.sharing.projects.includes(projectId)
  }

  public list(): readonly DeviceRecord[] {
    return this.state.devices
  }

  public byKey(key: Uint8Array): DeviceRecord | undefined {
    return this.state.devices.find((d) => equalBytes(fromBase64Url(d.staticKey), key))
  }

  public add(name: string, key: Uint8Array): DeviceRecord {
    const known = this.byKey(key)
    if (known) return known
    const at = this.now()
    const device: DeviceRecord = { id: toBase64Url(randomBytes(8)), name, staticKey: toBase64Url(key), pairedAt: at, lastSeenAt: at, alerts: 'plain' }
    this.state.devices.push(device)
    this.save()
    return device
  }

  public forgetAll(): number {
    const n = this.state.devices.length
    this.state.devices = []
    this.save()
    return n
  }

  public remove(id: string): boolean {
    const before = this.state.devices.length
    this.state.devices = this.state.devices.filter((d) => d.id !== id)
    if (this.state.devices.length === before) return false
    this.save()
    return true
  }

  public update(id: string, patch: { lastSeenAt?: number; push?: PushSubscriptionData | null; alerts?: DeviceRecord['alerts']; lang?: string }): void {
    const d = this.state.devices.find((x) => x.id === id)
    if (!d) return
    const { push, ...rest } = patch
    Object.assign(d, rest)
    if (push === null) delete d.push
    else if (push) d.push = push
    this.save()
  }

  private save(): void {
    atomicWriteSync(this.file, JSON.stringify(this.state, null, 2))
  }
}
