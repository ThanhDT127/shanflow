// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState, type KeyboardEvent } from 'react'
import { SmallChevron } from '../../icons'
import { RailMenu, type MenuPos } from '../../sidebar/RailMenu'
import { useT } from '../../../i18n'
import { lineText, type ScopeLine } from './allow-choices'
import { Button } from '../../controls'

export interface SplitItem {
  key: string
  label: string
  line: ScopeLine
  apart?: true | undefined
  pick: () => void
}

export function AllowSplit({
  primary,
  items,
  primaryAttrs
}: {
  primary: SplitItem
  items: SplitItem[]
  primaryAttrs: Record<string, unknown>
}) {
  const t = useT()
  const split = useRef<HTMLSpanElement>(null)
  const chev = useRef<HTMLButtonElement>(null)
  const [menu, setMenu] = useState<MenuPos | null>(null)
  const open = (fromKeyboard: boolean): void => {
    const r = split.current!.getBoundingClientRect()
    setMenu({ x: r.left, y: r.bottom, fromKeyboard })
  }
  const close = (): void => {
    setMenu(null)
    chev.current?.focus({ preventScroll: true })
  }
  const onSplitKey = (e: KeyboardEvent): void => {
    if (e.key !== 'ArrowDown' || !items.length) return
    e.preventDefault()
    open(true)
  }
  const onMenuKey = (e: KeyboardEvent): void => {
    e.stopPropagation()
    if (e.key !== 'Escape') return
    e.preventDefault()
    close()
  }
  return (
    <span className="dc-split" ref={split} onKeyDown={onSplitKey}>
      <Button variant="primary" data-tip={lineText(primary.line)} {...primaryAttrs} onClick={primary.pick}>
        {primary.label}
      </Button>
      {items.length > 0 && (
        <Button
          ref={chev}
          tabIndex={-1}
          variant="primary"
          className={menu ? 'chev on' : 'chev'}
          aria-label={t('thread.allow.moreWays')}
          data-tip={t('thread.allow.moreWays')}
          aria-haspopup="menu"
          aria-expanded={!!menu}
          onClick={() => (menu ? setMenu(null) : open(false))}
        >
          <SmallChevron />
        </Button>
      )}
      {menu && (
        <span className="dc-split-host" onKeyDown={onMenuKey}>
          <RailMenu pos={menu} onClose={() => setMenu(null)} className="ctx-menu perm-menu" alsoInside={[chev]}>
            {items.map((item) => (
              <ScopeRow key={item.key} item={item} />
            ))}
          </RailMenu>
        </span>
      )}
    </span>
  )
}

function ScopeRow({ item }: { item: SplitItem }) {
  const { line } = item
  return (
    <>
      {item.apart && <div className="rail-div" />}
      <button type="button" className="pm-item" onClick={item.pick}>
        <span className="l">{item.label}</span>
        <span className="d">
          {line.lead}
          {line.code && <code>{line.code}</code>}
          {line.tail}
        </span>
      </button>
    </>
  )
}
