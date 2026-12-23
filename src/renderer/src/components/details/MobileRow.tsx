// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef } from 'react'
import type { PhoneDevice, PhoneStatus } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { Button, Switch } from '../controls'
import { MobileMark } from '../icons'
import { InfoTip } from '../lib/InfoTip'
import { isJustNow, relTime } from '../lib/rel-time'
import { useNow } from '../lib/useNow'
import { trace } from '../lib/trace'

const log = trace('details')

export const phoneWithSessionOpen = (status: PhoneStatus, sessionId: string): PhoneDevice | undefined =>
  status.enabled && status.relay !== 'retrying' ? status.devices.find((d) => d.connected && d.open.includes(sessionId)) : undefined

export function MobileRow({ sessionId }: { sessionId: string }) {
  const status = useStore((s) => s.phone)
  const hydrate = useStore((s) => s.hydratePhone)
  const openSettings = useStore((s) => s.openSettings)
  const focus = useStore((s) => s.mobileFocus)
  const focused = useStore((s) => s.mobileFocused)
  const ref = useRef<HTMLButtonElement>(null)
  const t = useT()
  useEffect(() => {
    if (!status) void hydrate()
  }, [status, hydrate])
  useEffect(() => {
    if (!focus || !ref.current) return
    ref.current.scrollIntoView({ block: 'nearest' })
    ref.current.focus()
    focused()
  }, [focus, focused, status])
  if (!status) return null
  const paired = status.enabled && status.devices.length > 0
  const endWord = !status.enabled ? 'chrome.details.mobileSetUp' : paired ? 'chrome.details.mobileSettings' : 'chrome.details.mobilePair'
  return (
    <div className="dtl-sfm">
      <div className={`dtl-row sfm${phoneWithSessionOpen(status, sessionId) ? ' on' : ''}`}>
        <MobileMark className="g" />
        <span className="t">{t('chrome.details.mobile')}</span>
        {paired && <InfoTip title={t('chrome.details.mobile')} text={t('chrome.details.mobileMay')} />}
        <span className="end">
          <Button ref={ref} variant="ghost" small onClick={() => openSettings('phone')}>
            {t(endWord)}
          </Button>
        </span>
      </div>
      {paired && <MobileSub status={status} sessionId={sessionId} />}
    </div>
  )
}

function MobileSub({ status, sessionId }: { status: PhoneStatus; sessionId: string }) {
  const t = useT()
  const projectId = useStore((s) => s.sessions.find((x) => x.id === sessionId)?.projectId)
  const bypass = useStore((s) => s.effectiveOptions(sessionId).permissionMode === 'bypass')
  const awake = useStore((s) => !!s.keepAwake[sessionId])
  const down = status.relay === 'retrying'
  const { mode, projects } = status.sharing
  const shared = !!projectId && projects.includes(projectId)
  const awakeWord = t('files.rail.more.keepAwake')
  return (
    <div className="sfm-sub">
      {down && <div className="sfm-line warn">{t('settings.phone.relayDown')}</div>}
      {status.devices.map((d) => (
        <PhoneLine key={d.id} device={d} here={!down && d.connected && d.open.includes(sessionId)} live={!down && d.connected} />
      ))}
      {mode === 'only' && !shared && projectId && (
        <div className="sfm-line warn">
          <span className="sfm-words">{t('chrome.details.mobileNotShared')}</span>
          <Button variant="ghost" small onClick={() => void window.api.phoneSetSharing({ mode, projects: [...projects, projectId] })}>
            {t('chrome.details.mobileShare')}
          </Button>
        </div>
      )}
      {mode === 'only' && shared && <div className="sfm-line">{t('chrome.details.mobileShared')}</div>}
      {bypass && <div className="sfm-line">{t('chrome.details.mobileBypass')}</div>}
      <div className="sfm-awake">
        <span className="sfm-words">{awakeWord}</span>
        <InfoTip title={awakeWord} text={t('chrome.details.mobileAwakeAbout')} small end />
        <Switch
          className="sfm-awake-sw"
          on={awake}
          ariaLabel={awakeWord}
          onChange={() => {
            log('keepAwake', { on: !awake })
            useStore.getState().toggleKeepAwake(sessionId)
          }}
        />
      </div>
    </div>
  )
}

function PhoneLine({ device, here, live }: { device: PhoneDevice; here: boolean; live: boolean }) {
  const t = useT()
  const now = useNow()
  const ago = isJustNow(device.lastSeenAt, now) ? t('chrome.time.justNow') : t('chrome.time.ago', { time: relTime(device.lastSeenAt, now) })
  const state = here ? t('chrome.details.mobileHere') : live ? t('chrome.details.mobileConnected') : t('chrome.details.mobileSeen', { time: ago })
  return (
    <div className="sfm-phone">
      <span className={`sfm-dot${live ? ' ok' : ''}`} />
      <span className="sfm-words">{device.name}</span>
      <span className={`sfm-state${here ? ' here' : ''}`}>{state}</span>
    </div>
  )
}
