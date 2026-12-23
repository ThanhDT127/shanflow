// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { InWindowPlacement } from '../../lib/placement/mode'
import { useLayoutEffect, useRef } from 'react'
import { useStore } from '../../../store'
import { isShell, termFirst, termPicked } from '../../../store/term-items'
import { toolInWindow } from '../../../store/tool-scope'
import { PlacementShell } from '../../lib/placement/PlacementShell'
import { ListEdge } from '../../lib/placement/ListStop'
import { toolListWidth } from '../../lib/placement/widths'
import { RunItem } from './RunItem'
import { TerminalItem } from './TerminalItem'
import { TermBottomFrame } from './TermBottomFrame'
import { usePanelWide } from './usePanelWide'
import { TermListBody } from './TermListBody'
import { useTermListToggle } from './useTermListToggle'
import { focusComposer, TERMINAL_MODES } from './terminalTool'
import './termHostsMain'
import { useT } from '../../../i18n'

export function TerminalSurface({ placement }: { placement: InWindowPlacement }): React.JSX.Element | null {
  const inWindow = useStore((s) => toolInWindow(s, 'terminal'))
  if (inWindow) return null
  if (placement === 'bottom') return <TermBottomFrame>{(wide) => <TermBox placement="bottom" bottomWide={wide} />}</TermBottomFrame>
  return <TermBox placement={placement} />
}

function TermBox({ placement, bottomWide }: { placement: InWindowPlacement; bottomWide?: boolean }): React.JSX.Element {
  const measured = usePanelWide(placement)
  const listOnly = useStore((s) => placement === 'dock' && s.termPop)
  const wide = !listOnly && (bottomWide ?? measured)
  const picked = useStore(termPicked)
  const first = useStore(termFirst)
  const keepShown = useStore((s) => s.keepTermShown)
  const item = picked ?? (wide ? first : null)
  useLayoutEffect(() => {
    if (wide && item) keepShown(item)
  }, [wide, item, keepShown])
  if (listOnly) return <TerminalList placement="dock" />
  const aside = wide && placement !== 'popover' ? <TermListColumn placement={placement} /> : undefined
  if (item && isShell(item)) return <TerminalItem placement={placement} wide={wide} info={item} aside={aside} />
  if (item) return <RunItem placement={placement} wide={wide} run={item} aside={aside} />
  if (wide) return <NothingOpen placement={placement} aside={placement !== 'popover' ? <TermListColumn placement={placement} toggle={false} /> : undefined} />
  return <TerminalList placement={placement} />
}

function TerminalList({ placement }: { placement: InWindowPlacement }): React.JSX.Element {
  const t = useT()
  const placeTerminal = useStore((s) => s.placeTerminal)
  const closeTerminalTool = useStore((s) => s.closeTerminalTool)
  return (
    <PlacementShell
      className="term-list-box"
      placement={placement}
      allowedModes={TERMINAL_MODES}
      onPlacement={placeTerminal}
      widthTool="terminal"
      label={t('files.terminal.title')}
      title={<span className="nm">{t('files.terminal.title')}</span>}
      onDockEscape={focusComposer}
      closeInDock
      onClose={closeTerminalTool}
      closeTitle={t('common.close')}
    >
      <TermListBody />
    </PlacementShell>
  )
}

const colScroll: Partial<Record<InWindowPlacement, number>> = {}

function TermListColumn({ placement, toggle = true }: { placement: InWindowPlacement; toggle?: boolean }): React.JSX.Element {
  const t = useT()
  const list = toolListWidth('terminal')
  const ref = useRef<HTMLElement>(null)
  const lt = useTermListToggle(placement, undefined, 'beside')
  useLayoutEffect(() => {
    const list = ref.current!.querySelector('.t-list')
    if (list) list.scrollTop = colScroll[placement] ?? 0
  }, [placement])
  return (
    <aside
      ref={ref}
      className="term-col"
      aria-label={t('files.terminal.list')}
      style={{ width: list.css }}
      onScrollCapture={(e) => {
        if ((e.target as HTMLElement).matches('.t-list')) colScroll[placement] = (e.target as HTMLElement).scrollTop
      }}
    >
      <div className="ladder-head dock">
        {toggle && lt.toggle}
        <span className="nm">{t('files.terminal.title')}</span>
      </div>
      <TermListBody />
      <ListEdge list={list} box={() => ref.current} />
    </aside>
  )
}

function NothingOpen({ placement, aside }: { placement: InWindowPlacement; aside: React.ReactNode }): React.JSX.Element {
  const t = useT()
  const placeTerminal = useStore((s) => s.placeTerminal)
  const closeTerminalTool = useStore((s) => s.closeTerminalTool)
  return (
    <PlacementShell
      className="term-detail wide"
      placement={placement}
      widthTool="terminal"
      allowedModes={TERMINAL_MODES}
      onPlacement={placeTerminal}
      label={t('files.terminal.title')}
      title={null}
      aside={aside}
      onDockEscape={focusComposer}
      closeInDock
      onClose={closeTerminalTool}
      closeTitle={t('common.close')}
    >
      <div className="term-none">{t('files.terminal.none')}</div>
    </PlacementShell>
  )
}
