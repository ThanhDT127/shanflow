// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useCallback, useEffect, useState } from 'react'
import type { CodexPairing as Pairing, RemoteDevice, RemoteSyncStatus } from '@shared/protocol'
import { QrMark } from '../lib/QrMark'
import { relAgo } from '../lib/rel-time'
import { useT } from '../../i18n'

const REFETCH_BEFORE_MS = 60_000
const REFETCH_FLOOR_MS = 10_000

const pairUrl = (code: string): string => `https://chatgpt.com/codex/pair?pairing_code=${encodeURIComponent(code)}`

function PairingCard({ onClose }: { onClose(): void }): React.JSX.Element | null {
  const [pairing, setPairing] = useState<Pairing | null>(null)
  const t = useT()
  useEffect(() => {
    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const load = (): void => {
      void window.api.startCodexPairing().then((r) => {
        if (!live) return
        if (!('pairing' in r)) return onClose()
        setPairing(r.pairing)
        timer = setTimeout(load, Math.max(r.pairing.expiresAt - REFETCH_BEFORE_MS - Date.now(), REFETCH_FLOOR_MS))
      })
    }
    load()
    return () => {
      live = false
      clearTimeout(timer)
      void window.api.endCodexPairing()
    }
  }, [onClose])
  if (!pairing) return null
  return (
    <div className="dtl-rc-qr">
      <QrMark text={pairUrl(pairing.code)} />
      <span className="scan">{t('chrome.pairing.scan')}</span>
    </div>
  )
}

function DeviceRow({ device }: { device: RemoteDevice }): React.JSX.Element {
  const t = useT()
  return (
    <li className="dtl-rc-dev">
      <span className="n">{device.name}</span>
      {device.lastSeenAt !== undefined && <span className="w">{t('chrome.pairing.lastSeen', { ago: relAgo(device.lastSeenAt) })}</span>}
      <button type="button" onClick={() => void window.api.revokeCodexRemoteDevice(device.id)}>
        {t('common.remove')}
      </button>
    </li>
  )
}

export function CodexPairing({ status }: { status: RemoteSyncStatus }): React.JSX.Element {
  const devices = status.devices ?? []
  const [shownAt, setShownAt] = useState<number | null>(null)
  const close = useCallback(() => setShownAt(null), [])
  const t = useT()
  useEffect(() => {
    if (shownAt !== null && devices.length > shownAt) setShownAt(null)
  }, [shownAt, devices.length])
  return (
    <>
      <p className="dtl-note">{t('chrome.pairing.note')}</p>
      <div className="dtl-rc-more dtl-rc-codex">
        {devices.length > 0 && (
          <ul className="dtl-rc-devs">
            {devices.map((d) => (
              <DeviceRow key={d.id} device={d} />
            ))}
          </ul>
        )}
        <button
          type="button"
          className="dtl-rc-pair"
          aria-expanded={shownAt !== null}
          onClick={() => setShownAt((at) => (at === null ? devices.length : null))}
        >
          {t('chrome.pairing.pair')}
        </button>
        {shownAt !== null && <PairingCard onClose={close} />}
      </div>
    </>
  )
}
