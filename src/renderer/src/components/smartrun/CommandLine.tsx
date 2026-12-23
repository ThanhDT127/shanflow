// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'
import type { SmartRunType, SmartRunWorktree } from '@shared/protocol'
import { useStore } from '../../store'
import { ChevronDown } from '../icons'
import type { MenuPos } from '../sidebar/RailMenu'
import { HowMenu, WhereMenu, baseName, type Where } from './CommandLineMenus'
import { isComposing } from '../lib/keyboard'
import { runWorktreeOf } from './runFolder'
import { useT } from '../../i18n'

const KEEPS_RUNNING = /\b(dev|start|serve|watch|preview)\b|--watch/

type Menu = { which: 'where' | 'how'; pos: MenuPos }

export function CommandLine({ projectId }: { projectId: string }): React.JSX.Element {
  const { worktree, root, rootName } = useLineRoot(projectId)
  const typeSmartRun = useStore((s) => s.typeSmartRun)
  const findHowToRun = useStore((s) => s.findHowToRun)
  const [text, setText] = useState('')
  const [picked, setPicked] = useState<{ root: string | undefined; where: Where } | null>(null)
  const where = picked?.root === root ? picked.where : null
  const [focused, setFocused] = useState(false)
  const [menu, setMenu] = useState<Menu | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const open = focused || text !== '' || menu !== null
  const type: SmartRunType = KEEPS_RUNNING.test(text) ? 'service' : 'task'
  const steps = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  const reset = (): void => {
    setText('')
    input.current!.blur()
  }
  const go = (): void => {
    if (!steps.length) return
    void typeSmartRun(projectId, {
      steps,
      type,
      ...(worktree && { worktree }),
      ...(where && { dir: where.path })
    })
    reset()
  }
  const analyze = (): void => {
    if (!steps.length) return
    void findHowToRun(projectId, where ? `${text.trim()} · in ${where.label}` : text.trim())
    reset()
  }
  const closeMenu = (): void => {
    setMenu(null)
    input.current!.focus()
  }
  const onKeyDown = (e: React.KeyboardEvent): void => {
    if (isComposing(e)) return
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      go()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      reset()
    }
  }

  return (
    <div
      className={open ? 'cmd-line open' : 'cmd-line'}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
    >
      <LineField input={input} text={text} onText={setText} onKeyDown={onKeyDown} />
      {open && (
        <LineMeta
          folder={where?.label ?? rootName}
          canGo={steps.length > 0}
          menu={menu}
          onMenu={setMenu}
          onGo={go}
        />
      )}
      {menu?.which === 'where' && (
        <WhereMenu
          pos={menu.pos}
          root={root}
          rootName={rootName}
          where={where}
          onPick={(w) => {
            setPicked(w && { root, where: w })
            closeMenu()
          }}
          onClose={closeMenu}
        />
      )}
      {menu?.which === 'how' && (
        <HowMenu
          pos={menu.pos}
          onRun={() => {
            setMenu(null)
            if (steps.length) go()
            else input.current!.focus()
          }}
          onAnalyze={() => {
            setMenu(null)
            if (steps.length) analyze()
            else input.current!.focus()
          }}
          onClose={closeMenu}
        />
      )}
    </div>
  )
}

function useLineRoot(projectId: string): { worktree: SmartRunWorktree | undefined; root: string; rootName: string } {
  const wtPath = useStore((s) => runWorktreeOf(s, s.activeId)?.path)
  const wtName = useStore((s) => runWorktreeOf(s, s.activeId)?.name)
  const projectPath = useStore((s) => s.projects.find((p) => p.id === projectId)?.path ?? '')
  const root = wtPath ?? projectPath
  return { worktree: wtPath ? { path: wtPath, name: wtName ?? '' } : undefined, root, rootName: wtName ?? baseName(root) }
}

function LineField({
  input,
  text,
  onText,
  onKeyDown
}: {
  input: React.RefObject<HTMLTextAreaElement | null>
  text: string
  onText: (text: string) => void
  onKeyDown: (e: React.KeyboardEvent) => void
}): React.JSX.Element {
  const t = useT()
  return (
    <label className="cl-field">
      <span className="cl-in">
        <textarea
          ref={input}
          rows={1}
          value={text}
          spellCheck={false}
          autoComplete="off"
          aria-label={t('composer.run.line.placeholder')}
          onChange={(e) => onText(e.target.value)}
          onKeyDown={onKeyDown}
        />
        {!text && (
          <span className="cl-ph" aria-hidden="true">
            {t('composer.run.line.placeholder')}
          </span>
        )}
      </span>
    </label>
  )
}

function LineMeta({
  folder,
  canGo,
  menu,
  onMenu,
  onGo
}: {
  folder: string
  canGo: boolean
  menu: Menu | null
  onMenu: (m: Menu | null) => void
  onGo: () => void
}): React.JSX.Element {
  const t = useT()
  const toggle = (which: Menu['which'], e: React.MouseEvent<HTMLElement>): void => {
    const r = e.currentTarget.getBoundingClientRect()
    onMenu(
      menu?.which === which
        ? null
        : {
            which,
            pos: {
              x: which === 'how' ? r.right : r.left,
              y: r.bottom,
              fromKeyboard: e.detail === 0
            }
          }
    )
  }
  return (
    <div className="cl-meta">
      <button
        type="button"
        className={menu?.which === 'where' ? 'cl-chip on' : 'cl-chip'}
        data-tip={t('composer.run.line.where')}
        aria-haspopup="menu"
        aria-expanded={menu?.which === 'where'}
        onClick={(e) => toggle('where', e)}
      >
        {t('composer.run.line.in')} <b>{folder}</b>
        <ChevronDown className="cv" />
      </button>
      <span className="cl-go">
        <button type="button" className="cl-run" disabled={!canGo} onClick={onGo}>
          {t('composer.run.verb.run')}
        </button>
        <button
          type="button"
          className={menu?.which === 'how' ? 'cl-vpick on' : 'cl-vpick'}
          data-tip={t('composer.run.line.how')}
          aria-label={t('composer.run.line.how')}
          aria-haspopup="menu"
          aria-expanded={menu?.which === 'how'}
          onClick={(e) => toggle('how', e)}
        >
          <ChevronDown className="cv" />
        </button>
      </span>
    </div>
  )
}
