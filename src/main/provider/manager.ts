// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type {
  AppSettings,
  KeySaveResult,
  ModelId,
  ProviderId,
  ProviderSettings,
  ProviderStatus
} from '@shared/protocol'
import {
  PROVIDER_DEFS,
  PROVIDERS,
  effectiveBaseUrl,
  effectiveModels,
  isSecureUpstream,
  parseProviderModel
} from '@shared/providers'
import type { HelperRun, LoginChange, ProviderPort, ProviderRoute } from '../ports'
import { ProviderProxy } from './proxy'
import { RemovedKey } from './removed-key'
import type { ProviderKeyStore } from './keys'
import type { KeyCheckers } from './key-check'
import { logger } from '../platform/logger'

const mlog = logger('provider/manager')

export interface ProviderManagerDeps {
  getSettings(): AppSettings
  saveSettings(patch: Partial<AppSettings>): void
  keys: ProviderKeyStore
  keyChecks?: KeyCheckers
  upstream?(provider: ProviderId): string
}

const HELPERS = 'app-helpers'

const OFFERED = PROVIDER_DEFS.filter((d) => d.id === 'claude')

const isProvider = (id: string | undefined): id is ProviderId => id !== undefined && id in PROVIDERS

export class ProviderManager implements ProviderPort {
  private readonly proxy: ProviderProxy
  private readonly refused = new Set<ProviderId>()
  private readonly checking = new Map<ProviderId, AbortController>()
  private readonly listeners = new Set<(status: ProviderStatus[]) => void>()
  private readonly removed = new RemovedKey()
  private readonly loginListeners = new Set<(change: LoginChange) => void>()

  public constructor(private deps: ProviderManagerDeps) {
    this.proxy = new ProviderProxy({
      getKey: (p, token) => this.deps.keys.get(p) ?? this.removed.for(token),
      upstream: (p) => this.deps.upstream?.(p) ?? PROVIDERS[p].baseUrl,
      secrets: () => [...this.deps.keys.allSecrets(), ...this.removed.secrets()],
      onKeyAnswer: (p, key, accepted) => this.keyAnswered(p, key, accepted)
    })
  }

  public onChanged(listener: (status: ProviderStatus[]) => void): void {
    this.listeners.add(listener)
  }

  public onLoginChanged(listener: (change: LoginChange) => void): void {
    this.loginListeners.add(listener)
  }

  public engineProcess(token: string, started: boolean): void {
    this.removed.process(token, started)
  }

  private loginChanged(change: LoginChange): void {
    mlog.info(`Claude now runs on ${change === 'new-key' ? 'another API key' : this.hasKey('claude') ? 'the API key' : 'Claude Code’s own login'}`)
    for (const listener of this.loginListeners) listener(change)
  }

  public hasKey(provider: string): boolean {
    return this.deps.keys.has(provider)
  }

  public keyAnswered(provider: ProviderId, key: string, accepted: boolean): void {
    if (accepted !== this.refused.has(provider) || this.deps.keys.get(provider) !== key) return
    if (accepted) this.refused.delete(provider)
    else this.refused.add(provider)
    mlog.info(`${provider} key ${accepted ? 'works again' : 'turned down'}`)
    for (const listener of this.listeners) listener(this.status())
  }

  public status(): ProviderStatus[] {
    const settings = this.deps.getSettings().providers
    return OFFERED.map((def) => {
      const baseUrl = effectiveBaseUrl(def, settings[def.id])
      return {
        id: def.id,
        label: def.label,
        tier: def.tier,
        enabled: settings[def.id]?.enabled ?? false,
        hasKey: this.deps.keys.has(def.id),
        baseUrl,
        models: effectiveModels(def, settings[def.id]),
        keyRequired: def.keyRequired,
        note: def.note,
        allowInsecureHost: settings[def.id]?.allowInsecureHost ?? false,
        insecureHost: !isSecureUpstream(baseUrl),
        keyStoreAvailable: this.deps.keys.available(),
        keyEnd: this.deps.keys.end(def.id),
        ...(this.refused.has(def.id) ? { keyRefused: true as const } : {})
      }
    })
  }

  private usable(provider: ProviderId): boolean {
    return provider === 'claude' && this.hasKey(provider)
  }

  public async ensureProxy(): Promise<void> {
    if (!this.usable('claude')) return
    try {
      await this.proxy.start()
    } catch (e) {
      mlog.warn(`provider proxy failed to start: ${e instanceof Error ? e.message : e}`)
    }
  }

  public envForSession(sessionId: string, { provider, model }: ProviderRoute): Record<string, string> {
    if (!isProvider(provider)) return {}
    const def = PROVIDERS[provider]
    if (provider !== 'claude') throw new Error(`${def.label} isn’t available in ShanFlow. Pick another model.`)
    const url = this.proxy.url
    if (!url) {
      throw new Error(`${def.label} routing proxy is still starting — try again in a moment.`)
    }
    const token = this.proxy.registerSession(sessionId, { provider, model: parseProviderModel(model).model })
    return { ANTHROPIC_BASE_URL: url, ANTHROPIC_AUTH_TOKEN: token }
  }

  public helper({ provider }: ProviderRoute, wanted: ModelId): HelperRun | null {
    if (!isProvider(provider)) return { model: wanted }
    if (!this.usable(provider) || !this.proxy.url) return null
    return { model: wanted, env: this.envForSession(`${HELPERS}:${provider}`, { provider, model: wanted }) }
  }

  public releaseSession(sessionId: string): void {
    this.proxy.releaseSession(sessionId)
  }

  public async setProviderKey(provider: ProviderId, typed: string): Promise<KeySaveResult> {
    const key = typed.trim()
    this.checking.get(provider)?.abort()
    const check = new AbortController()
    this.checking.set(provider, check)
    const answer = (await this.deps.keyChecks?.[provider]?.(key, check.signal)) ?? 'unchecked'
    if (this.checking.get(provider) === check) this.checking.delete(provider)
    if (check.signal.aborted) return { outcome: 'cancelled', providers: this.status() }
    if (answer === 'refused') return { outcome: 'refused', providers: this.status() }
    const first = !this.hasKey(provider)
    this.deps.keys.set(provider, key)
    this.removed.forget()
    this.refused.delete(provider)
    await this.ensureProxy()
    this.loginChanged(first ? 'login' : 'new-key')
    return { outcome: answer === 'accepted' ? 'saved' : 'unchecked', providers: this.status() }
  }

  public async cancelProviderKey(provider: ProviderId): Promise<void> {
    this.checking.get(provider)?.abort()
  }

  public async clearKey(provider: ProviderId): Promise<ProviderStatus[]> {
    if (!this.hasKey(provider)) return this.status()
    const key = this.deps.keys.get(provider)
    this.deps.keys.clear(provider)
    this.removed.keep(key)
    this.refused.delete(provider)
    this.loginChanged('login')
    return this.status()
  }

  public async saveProviderSettings(provider: ProviderId, patch: ProviderSettings): Promise<ProviderStatus[]> {
    const current = this.deps.getSettings().providers
    this.deps.saveSettings({
      providers: { ...current, [provider]: { ...current[provider], ...patch } }
    })
    await this.ensureProxy()
    return this.status()
  }

  public shutdown(): void {
    this.proxy.stop()
  }
}
