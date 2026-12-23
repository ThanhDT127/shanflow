// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect } from 'react'
import { PHONE_AVAILABLE } from '@shared/protocol'
import { useStore } from '../../store'
import { useT } from '../../i18n'
import { MobileMark } from '../icons'
import { phoneWithSessionOpen } from '../details/MobileRow'

export function ShanFlowMobileMark({ sessionId }: { sessionId: string }): React.JSX.Element | null {
  const status = useStore((s) => s.phone)
  const hydrate = useStore((s) => s.hydratePhone)
  const open = useStore((s) => s.openMobileRow)
  const t = useT()
  useEffect(() => {
    if (PHONE_AVAILABLE && !status) void hydrate()
  }, [status, hydrate])
  const here = PHONE_AVAILABLE && status ? phoneWithSessionOpen(status, sessionId) : undefined
  if (!here) return null
  return (
    <span className="tb-phone-wrap no-drag">
      <button className="tb-phone sfm" aria-label={t('chrome.remote.mobileOpenOn', { name: here.name })} data-tip={t('chrome.details.mobile')} onClick={open}>
        <MobileMark />
      </button>
    </span>
  )
}
