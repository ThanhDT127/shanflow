// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import { useStore } from '../../store'
import { Plus, Search } from '../icons'
import { FilterField } from '../lib/FilterField'
import { SortMenu } from '../lib/SortMenu'
import { isCmdOrCtrl, isComposing, keyLetter } from '../lib/keyboard'
import { useT } from '../../i18n'

export type SideFind = ReturnType<typeof useSideFind>

const isFindChord = (e: KeyboardEvent): boolean => isCmdOrCtrl(e) && !e.shiftKey && !e.altKey && keyLetter(e) === 'f'

export function useSideFind(toTree: () => void) {
  const text = useStore((s) => s.sidebarFilter)
  const setText = (v: string | null | ((prev: string | null) => string | null)): void => {
    const s = useStore.getState()
    s.setSidebarFilter(typeof v === 'function' ? v(s.sidebarFilter) : v)
  }
  useEffect(() => () => useStore.getState().setSidebarFilter(null), [])
  const input = useRef<HTMLInputElement>(null)
  const btn = useRef<HTMLButtonElement>(null)

  const close = (then = (): void => btn.current?.focus()): void => {
    flushSync(() => setText(null))
    then()
  }
  const onKeyDown = (e: KeyboardEvent<HTMLElement>): void => {
    if (e.defaultPrevented || isComposing(e) || !isFindChord(e) || !e.currentTarget.contains(e.target as Node)) return
    e.preventDefault()
    flushSync(() => setText((v) => v ?? ''))
    input.current?.focus()
    input.current?.select()
  }
  const fieldKey = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (isComposing(e) || (e.key !== 'Escape' && e.key !== 'ArrowDown')) return
    e.preventDefault()
    e.stopPropagation()
    if (e.key === 'ArrowDown') toTree()
    else if (text) setText('')
    else close(toTree)
  }
  return { q: text?.trim().toLowerCase() ?? '', text, setText, close, onKeyDown, fieldKey, input, btn }
}

export function ListLabel({ find, empty }: { find: SideFind; empty: boolean }) {
  const addProject = useStore((s) => s.addProject)
  const t = useT()
  const here = useStore((s) =>
    s.workspaces.length > 1 ? s.workspaces.find((w) => w.id === s.activeWorkspaceId)?.name : undefined
  )
  const { text, setText, close } = find

  if (text != null)
    return (
      <div className="sb-label">
        <FilterField
          icon
          className="side-find"
          onClear={() => close()}
          ref={find.input}
          autoFocus
          placeholder={t('chrome.recent.filterPlaceholder')}
          aria-label={t('chrome.recent.filterLabel')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={find.fieldKey}
          onBlur={() => !text.trim() && setText(null)}
        />
      </div>
    )
  return (
    <div className="sb-label">
      {
}
      <span className="sb-ws">{here ?? t('chrome.sidebar.projects')}</span>
      {!empty && (
        <span className="lbl-acts">
          <button ref={find.btn} className="lbl-act" data-tip={t('chrome.recent.filterLabel')} aria-label={t('chrome.recent.filterLabel')} onClick={() => setText('')}>
            <Search />
          </button>
          <SortMenu />
          <button className="lbl-act" data-tip={t('chrome.sidebar.addProject')} aria-label={t('chrome.sidebar.addProject')} onClick={addProject}>
            <Plus />
          </button>
        </span>
      )}
    </div>
  )
}
