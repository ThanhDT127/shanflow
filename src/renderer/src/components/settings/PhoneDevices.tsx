// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { PhoneDevice } from '@shared/protocol'
import { useT } from '../../i18n'
import { Button, Switch } from '../controls'
import { PhoneMark } from '../icons'
import { StateDot } from '../lib/FactDot'
import { InfoTip } from '../lib/InfoTip'
import { isJustNow, relTime } from '../lib/rel-time'
import { useNow } from '../lib/useNow'

const api = window.api

export function PhoneDevices({ devices }: { devices: PhoneDevice[] }) {
  const t = useT()
  return (
    <div className="sx-g" data-find="">
      <div className="phone-devices-h">
        <b>
          {t('settings.phone.phones')}
          <InfoTip title={t('settings.phone.phones')} text={t('settings.phone.awakeNote')} />
        </b>
        {devices.length > 0 && <span className="phone-devices-n">{devices.length}</span>}
      </div>
      <div className="sx-box prm-box phone-box">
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
      <div className="sx-head phone-dev phone-confirm">
        <PhoneMark className="phone-dev-mark" />
        <div className="sx-head-t">
          <b>{t('settings.phone.removeAsk', { name: device.name })}</b>
          <span>{t('settings.phone.removeMeans')}</span>
        </div>
        <span className="phone-row-btns">
          <Button variant="danger" onClick={() => void api.phoneRemoveDevice(device.id)}>
            {t('settings.phone.remove')}
          </Button>
          <Button onClick={() => setConfirming(false)}>{t('common.cancel')}</Button>
        </span>
      </div>
    )
  const ago = isJustNow(device.lastSeenAt, now) ? t('chrome.time.justNow') : t('chrome.time.ago', { time: relTime(device.lastSeenAt, now) })
  return (
    <div className="sx-head phone-dev">
      <PhoneMark className="phone-dev-mark" />
      <div className="sx-head-t">
        <b>{device.name}</b>
        <span className="phone-seen">
          {device.connected ? (
            <>
              <StateDot ok />
              {t('settings.phone.connected')}
            </>
          ) : (
            t('settings.phone.lastSeen', { time: ago })
          )}
        </span>
      </div>
      <span className="phone-row-btns">
        <span className="phone-plain">
          {t('settings.phone.plainAlerts')}
          <Switch
            on={device.alerts === 'plain'}
            ariaLabel={t('settings.phone.plainAlertsFor', { name: device.name })}
            tip={t('settings.phone.plainAlertsTip')}
            onChange={(on) => void api.phoneSetDeviceAlerts(device.id, on ? 'plain' : 'full')}
          />
        </span>
        <Button onClick={() => setConfirming(true)}>{t('settings.phone.remove')}</Button>
      </span>
    </div>
  )
}
