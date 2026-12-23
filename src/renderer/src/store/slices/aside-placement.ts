// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PlacementMode } from '../../components/lib/placement/mode'
import type { AsideState } from '../types'
import type { Slice, StoreGet, StoreSet } from './kit'
import { floatedFacet, panelOpen, reviewDockShown } from '../dock-visibility'
import { TOOL_IDS, type ToolId } from '../tool-slot'
import { patchPanel } from '../aside-asks'
import { asideOpen } from '../aside-selectors'
import { usage } from '../../usage'

const STORAGE_KEY = 'aside-placement'

export type AsidePlacement = Extract<PlacementMode, 'popover' | 'float' | 'dock'>

export const ASIDE_MODES: AsidePlacement[] = ['popover', 'float', 'dock']

function readAsidePlacement(): AsidePlacement {
  try {
    const p = localStorage.getItem(STORAGE_KEY)
    return p === 'float' || p === 'dock' ? p : 'popover'
  } catch {
    return 'popover'
  }
}
function saveAsidePlacement(p: AsidePlacement): void {
  try {
    localStorage.setItem(STORAGE_KEY, p)
  } catch {
  }
}

export interface AsidePlacementSlice {
  asidePlacement: AsidePlacement
  setAsidePlacement(p: AsidePlacement): void
  toggleAsides(): void
}

function setActiveOpen(set: StoreSet, get: StoreGet, change: (open: boolean) => boolean): void {
  const id = get().activeId
  if (id) patchPanel(set, id, (st) => ({ open: change(st.open) }))
}

const docked = (get: StoreGet): boolean => {
  const s = get()
  return s.panelFacet === 'asides' && panelOpen(s) && !reviewDockShown(s)
}

function countOpening(get: StoreGet): void {
  if (!asideOpen(get()) && !docked(get)) usage.count('panel.opened', { panel: 'side-chat' })
}

export function showAsides(get: StoreGet): Partial<AsideState> {
  countOpening(get)
  if (get().asidePlacement !== 'dock') return { open: true }
  get().revealFacet('asides')
  return {}
}

export const createAsidePlacementSlice: Slice<AsidePlacementSlice> = (set, get) => ({
  asidePlacement: readAsidePlacement(),

  setAsidePlacement: (p) => {
    const from = get().asidePlacement
    if (p === from) return
    saveAsidePlacement(p)
    if (p === 'dock') {
      setActiveOpen(set, get, () => false)
      set({ asidePlacement: p })
      return get().revealFacet('asides')
    }
    if (from === 'dock' && docked(get)) {
      get().toggleDockCollapsed()
      setActiveOpen(set, get, () => true)
    }
    set({ asidePlacement: p })
  },

  toggleAsides: () => {
    countOpening(get)
    const s = get()
    if (s.asidePlacement === 'dock') return s.showFacet('asides')
    const floated = floatedFacet(s) as ToolId | null
    if (s.asidePlacement === 'float' && !asideOpen(s) && floated && TOOL_IDS.includes(floated)) s.dismissTool(floated)
    setActiveOpen(set, get, (open) => !open)
  }
})
