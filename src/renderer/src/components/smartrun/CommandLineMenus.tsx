// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useState } from 'react'
import type { SmartRunFolder } from '@shared/protocol'
import { Check } from '../icons'
import { RailMenu, type MenuPos } from '../sidebar/RailMenu'
import { useT } from '../../i18n'

export const baseName = (path: string): string =>
  path
    .replace(/[\\/]+$/, '')
    .split(/[\\/]/)
    .pop() ?? path

export interface Where {
  path: string
  label: string
}

export function HowMenu({
  pos,
  onRun,
  onAnalyze,
  onClose
}: {
  pos: MenuPos
  onRun: () => void
  onAnalyze: () => void
  onClose: () => void
}): React.JSX.Element {
  const t = useT()
  return (
    <RailMenu pos={pos} onClose={onClose} className="cl-menu cl-how" beside>
      <MenuItem icon={playIcon()} label={t('composer.run.verb.run')} hint={t('composer.run.line.runHint')} onPick={onRun} />
      <MenuItem
        icon={findIcon()}
        label={t('composer.run.line.analyze')}
        hint={t('composer.run.line.analyzeHint')}
        onPick={onAnalyze}
      />
    </RailMenu>
  )
}

const playIcon = (): React.JSX.Element => (
  <svg className="cl-play" viewBox="0 0 10 10" aria-hidden="true">
    <path d="M2 1.5l6 3.5-6 3.5z" />
  </svg>
)

export function WhereMenu({
  pos,
  root,
  rootName,
  where,
  onPick,
  onClose
}: {
  pos: MenuPos
  root: string
  rootName: string
  where: Where | null
  onPick: (w: Where | null) => void
  onClose: () => void
}): React.JSX.Element {
  const t = useT()
  const [folders, setFolders] = useState<SmartRunFolder[]>([])
  useEffect(() => {
    void window.api.smartRunFolders(root).then(setFolders, () => setFolders([]))
  }, [root])
  const choose = async (): Promise<void> => {
    const dir = await window.api.pickFolder()
    if (dir) onPick(dir === root ? null : { path: dir, label: `${baseName(dir)}/` })
    else onClose()
  }
  return (
    <RailMenu pos={pos} onClose={onClose} className="cl-menu">
      <MenuItem cur={!where} label={rootName} hint={t('composer.run.line.thisFolder')} onPick={() => onPick(null)} />
      {folders.map((f) => {
        const path = `${root}/${f.name}`
        return (
          <MenuItem
            key={f.name}
            cur={where?.path === path}
            label={`${f.name}/`}
            hint={f.file}
            onPick={() => onPick({ path, label: `${f.name}/` })}
          />
        )
      })}
      <div className="rail-div" />
      <MenuItem label={t('composer.run.line.choose')} onPick={() => void choose()} />
    </RailMenu>
  )
}

function MenuItem({
  cur,
  icon,
  label,
  hint,
  onPick
}: {
  cur?: boolean
  icon?: React.JSX.Element
  label: string
  hint?: string
  onPick: () => void
}): React.JSX.Element {
  return (
    <button type="button" className={cur ? 'cur' : undefined} onClick={onPick}>
      {icon ? <span className="cl-ic">{icon}</span> : <Check className="cl-ck" />}
      {label}
      {hint && <span className="cl-r">{hint}</span>}
    </button>
  )
}

export function findIcon(): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
      <path d="M20 3v4M22 5h-4" />
    </svg>
  )
}
