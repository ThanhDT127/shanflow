// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createContext, useState, type ComponentType, type MouseEvent } from 'react'
import { getT } from '../../../i18n'
import type { MenuPos } from '../../sidebar/RailMenu'

export interface FileMenuProps {
  path: string
  line?: number | undefined
  pos: MenuPos
  onClose: () => void
}

export const revealLabel = (): string =>
  getT()(window.api.platform === 'win32' ? 'thread.file.showInExplorer' : 'thread.file.revealInFinder')

export const FileLinkMenuContext = createContext<ComponentType<FileMenuProps> | null>(null)

export function useFileMenu(): { pos: MenuPos | null; close: () => void; onContextMenu: (e: MouseEvent) => void } {
  const [pos, setPos] = useState<MenuPos | null>(null)
  return {
    pos,
    close: () => setPos(null),
    onContextMenu: (e) => {
      e.preventDefault()
      e.stopPropagation()
      setPos({ x: e.clientX, y: e.clientY })
    }
  }
}
