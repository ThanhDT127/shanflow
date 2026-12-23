// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { AGY_MIN_VERSION, agyTooOld } from '@shared/antigravity'
import type { EngineAuth, EngineState, ExternalEngine } from '@shared/protocol'
import type { MessageKey } from '@shared/i18n'
import { getT } from '../../i18n'
import { SIGNED_OUT_BANNER, reasonFor, type EngineBanner } from './engine-copy'

const CODEX_WORD: Record<Exclude<EngineState, 'ready'>, MessageKey> = {
  'signed-out': 'chrome.engine.word.signedOut',
  rejected: 'chrome.engine.word.signedOut',
  missing: 'chrome.engine.status.missing',
  unknown: 'chrome.engine.button.checking',
  unsupported: 'chrome.engine.status.unsupported',
  'cant-start': 'chrome.engine.status.cantStart'
}

const AGY_WORD: Record<Exclude<EngineState, 'ready'>, MessageKey> = {
  'signed-out': 'chrome.engine.status.signedOut',
  rejected: 'chrome.engine.status.signedOut',
  missing: 'chrome.engine.status.missing',
  unknown: 'chrome.engine.button.checking',
  unsupported: 'chrome.engine.status.unsupported',
  'cant-start': 'chrome.engine.word.couldntStart'
}

export const engineStateWord = (engine: ExternalEngine, state: EngineState): string =>
  getT()(state === 'ready' ? 'chrome.engine.status.ready' : (engine === 'codex' ? CODEX_WORD : AGY_WORD)[state])

export const agyOutdated = (auth: EngineAuth | undefined): boolean => auth?.engine === 'antigravity' && auth.state === 'unsupported' && agyTooOld(auth.detail)

function agyReason(auth: EngineAuth): string | undefined {
  switch (auth.state) {
    case 'missing':
      return getT()('chrome.engine.agy.install')
    case 'unsupported':
      return agyOutdated(auth) ? getT()('chrome.engine.agy.outdated', { version: auth.detail ?? '', min: AGY_MIN_VERSION }) : getT()('chrome.engine.agy.unsupported')
    case 'cant-start':
      return getT()('chrome.engine.agy.cantStart')
    case 'signed-out':
    case 'rejected':
      return getT()('chrome.engine.agy.signIn')
    default:
      return undefined
  }
}

export function engineReason(auth: EngineAuth): string | undefined {
  return auth.engine === 'codex' ? reasonFor(auth) : agyReason(auth)
}

export function agyBannerFor(auth: EngineAuth): EngineBanner | undefined {
  const t = getT()
  switch (auth.state) {
    case 'signed-out':
    case 'rejected':
      return { ...SIGNED_OUT_BANNER, action: 'signIn' }
    case 'missing':
      return { word: t('chrome.engine.agy.notInstalled'), message: t('chrome.engine.agy.setUpHere'), action: 'signIn' }
    case 'unsupported':
      return agyOutdated(auth)
        ? { word: t('chrome.engine.agy.outdatedWord'), message: t('chrome.engine.agy.updateHere'), action: 'update' }
        : { word: t('chrome.engine.agy.cliUnsupported'), message: t('chrome.engine.agy.updateIt'), action: 'settings' }
    case 'cant-start':
      return { word: t('chrome.engine.agy.cantStartWord'), message: t('chrome.engine.banner.checkAgain'), action: 'check' }
    default:
      return undefined
  }
}
