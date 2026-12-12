// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'
import type { BrowserPage } from '@shared/protocol'
import { browserHost, useStore } from './state/bound'
import { useDismiss } from '../lib/overlay/useDismiss'
import { copyText } from '../lib/clipboard'
import { heldTip } from './heldTip'
import { DeviceSizeFly } from './menu/DeviceSizeFly'
import { DownloadsFly } from './menu/DownloadsFly'
import { MenuItem } from './menu/Flyout'
import { HistoryFly } from './menu/HistoryFly'
import { fileUrlPath } from './address'
import { openOutside } from './openOutside'
import { ProjectDataItems } from './ProjectDataItems'
import { ZoomStepper } from './ZoomStepper'
import { chordLabel } from '../lib/chords'
import { useT } from '../../i18n'

export function PageMenu({ page }: { page: BrowserPage }): React.JSX.Element {
  const t = useT()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useDismiss(open, ref, () => setOpen(false))
  return (
    <div className={`bw-more${open ? ' open' : ''}`} ref={ref}>
      <button className="ico-btn" data-tip={t('common.more')} aria-label={t('common.more')} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24">
          <circle cx="5" cy="12" r=".6" />
          <circle cx="12" cy="12" r=".6" />
          <circle cx="19" cy="12" r=".6" />
        </svg>
      </button>
      {open && <MenuBody page={page} close={() => setOpen(false)} />}
    </div>
  )
}

function MenuBody({ page, close }: { page: BrowserPage; close: () => void }): React.JSX.Element {
  const t = useT()
  const held = useStore((s) => heldTip(s, page))
  const openFind = useStore((s) => s.openBrowserFind)
  const print = useStore((s) => s.printBrowserPage)
  const { shotToMessage, openPath } = browserHost()
  const act = (fn: () => void) => () => {
    close()
    fn()
  }
  const { url } = page
  const blank = !url
  return (
    <div className="bw-menu" role="menu">
      <MenuItem label={t('files.browser.find')} keys={chordLabel('find')} held={held} off={blank} onClick={act(() => openFind(page.id))} />
      <ZoomStepper page={page} />
      <MenuItem label={t('files.browser.menu.print')} off={blank} onClick={act(() => print(page.id))} />
      <hr />
      {shotToMessage && <MenuItem label={t('files.browser.menu.shot')} off={blank} onClick={act(() => shotToMessage(page.id))} />}
      <DeviceSizeFly page={page} held={held} close={close} />
      <hr />
      <DownloadsFly sessionId={page.sessionId} />
      <HistoryFly pageId={page.id} close={close} />
      <hr />
      <MenuItem label={t('files.browser.menu.openOutside')} keys="↗" off={blank || (!openPath && !!fileUrlPath(url))} onClick={act(() => openOutside(url))} />
      <MenuItem label={t('files.browser.menu.copyAddress')} off={blank} onClick={act(() => void copyText(url))} />
      <hr />
      <ProjectDataItems page={page} act={act} />
    </div>
  )
}
