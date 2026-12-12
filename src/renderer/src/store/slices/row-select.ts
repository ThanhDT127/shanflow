// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ProjectId, Session, SessionId } from '@shared/protocol'
import type { State } from '../types'
import type { Slice } from './kit'

export interface RowSel {
  projectId: ProjectId
  ids: SessionId[]
  anchor: SessionId
}

export interface SelMenu {
  kind: 'verbs' | 'move'
  pos: { x: number; y: number; fromKeyboard?: boolean }
}

export interface RowSelectSlice {
  rowSel: RowSel | null
  selMenu: SelMenu | null
  selDelete: boolean
  setRowSel(sel: RowSel | null): void
  openSelMenu(menu: SelMenu | null): void
  askDeleteRows(on: boolean): void
}

export function selectedRows(s: Pick<State, 'rowSel' | 'sessions'>): Session[] {
  return (s.rowSel?.ids ?? []).flatMap((id) => s.sessions.find((x) => x.id === id) ?? [])
}

export const multiSelected = (s: Pick<State, 'rowSel' | 'sessions'>): boolean => selectedRows(s).length > 1

export const createRowSelectSlice: Slice<RowSelectSlice> = (set) => ({
  rowSel: null,
  selMenu: null,
  selDelete: false,
  setRowSel: (rowSel) => set(rowSel ? { rowSel } : { rowSel: null, selMenu: null }),
  openSelMenu: (selMenu) => set({ selMenu }),
  askDeleteRows: (selDelete) => set({ selDelete, selMenu: null })
})
