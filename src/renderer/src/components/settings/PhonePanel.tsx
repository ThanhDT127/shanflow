// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { PhoneDevice, PhoneStatus } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { Button, Switch } from '../controls'
import { QrMark } from '../lib/QrMark'
import { isJustNow, relTime } from '../lib/rel-time'
import { useNow } from '../lib/useNow'
import { trace } from '../lib/trace'
import { PermBox, PermRow } from './perm/PermParts'

const api = window.api
const log = trace('settings')

export function PhonePanel() {
  const status = useStore((s) => s.phone)
  const hydrate = useStore((s) => s.hydratePhone)
  const t = useT()
  useEffect(() => {
    void hydrate()
  }, [hydrate])
  if (!status) return null
  return (
    <>
      <PermBox>
        <PermRow title={t('settings.phone.label')} sub={t('settings.phone.teach')}>
          <Switch
            on={status.enabled}
            ariaLabel={t('settings.phone.label')}
            onChange={(on) => {
              log('write', { key: 'phone', value: on })
              void api.phoneSetEnabled(on)
            }}
          />
        </PermRow>
        {status.enabled && <PairRow status={status} />}
      </PermBox>
      {status.enabled && <Devices devices={status.devices} />}
    </>
  )
}

const pair = (): void => void api.phoneStartPairing()

function PairRow({ status }: { status: PhoneStatus }) {
  const t = useT()
  const p = status.pairing
  if (p?.state === 'open') return <QrRow url={p.url} expiresAt={p.expiresAt} offline={status.relay === 'retrying'} />
  if (status.relay === 'retrying')
    return (
      <PermRow title={t('settings.phone.pair')} sub={t('settings.phone.relayDown')} warn>
        <Button variant="primary" disabled>
          {t('settings.phone.pairBtn')}
        </Button>
      </PermRow>
    )
  if (p?.state === 'paired')
    return (
      <PermRow title={t('settings.phone.paired', { name: p.name })}>
        <Button onClick={pair}>{t('settings.phone.pairAnother')}</Button>
      </PermRow>
    )
  const [title, btn] =
    p?.state === 'expired' ? [t('settings.phone.expired'), t('settings.phone.newCode')] : [t('settings.phone.pair'), t('settings.phone.pairBtn')]
  return (
    <PermRow title={title}>
      <Button variant="primary" onClick={pair} disabled={status.relay !== 'online'}>
        {btn}
      </Button>
    </PermRow>
  )
}

function QrRow({ url, expiresAt, offline }: { url: string; expiresAt: number; offline: boolean }) {
  const t = useT()
  const now = useNow()
  const left = Math.max(0, Math.ceil((expiresAt - now) / 1000))
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
  return (
    <div className="sx-head phone-qr">
      <div className="phone-qr-plate">
        <QrMark text={url} className="phone-qr-mark" />
      </div>
      <div className="sx-head-t">
        <b>{t('settings.phone.scan')}</b>
        <span className="phone-qr-left">{offline ? t('settings.phone.relayDown') : t('settings.phone.expiresIn', { time: clock })}</span>
      </div>
      <Button onClick={() => void api.phoneCancelPairing()}>{t('common.cancel')}</Button>
    </div>
  )
}

function Devices({ devices }: { devices: PhoneDevice[] }) {
  const t = useT()
  return (
    <div className="sx-g" data-find="">
      <div className="phone-devices-h">
        <b>{t('settings.phone.phones')}</b>
        {devices.length > 0 && <span className="phone-devices-n">{devices.length}</span>}
      </div>
      <div className="sx-box prm-box">
        {devices.length === 0 ? <div className="phone-empty">{t('settings.phone.none')}</div> : devices.map((d) => <DeviceRow key={d.id} device={d} />)}
      </div>
    </div>
  )
}

function DeviceRow({ device }: { device: PhoneDevice }) {
  const t = useT()
  const now = useNow()
  const [confirming, setConfirming] = useState(false)
  if (confirming)
    return (
      <PermRow title={t('settings.phone.removeAsk', { name: device.name })} sub={t('settings.phone.removeMeans')}>
        <span className="phone-row-btns">
          <Button variant="danger" onClick={() => void api.phoneRemoveDevice(device.id)}>
            {t('settings.phone.remove')}
          </Button>
          <Button onClick={() => setConfirming(false)}>{t('common.cancel')}</Button>
        </span>
      </PermRow>
    )
  const ago = isJustNow(device.lastSeenAt, now) ? t('chrome.time.justNow') : t('chrome.time.ago', { time: relTime(device.lastSeenAt, now) })
  const seen = device.connected ? t('settings.phone.connected') : t('settings.phone.lastSeen', { time: ago })
  return (
    <PermRow title={device.name} sub={seen}>
      <Button onClick={() => setConfirming(true)}>{t('settings.phone.remove')}</Button>
    </PermRow>
  )
}
