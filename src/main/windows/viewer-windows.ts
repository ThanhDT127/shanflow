// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ViewerWindow } from '@shared/protocol'

let open: ViewerWindow[] = []
let notify: (open: ViewerWindow[]) => void = () => {}

export function onViewerWindows(cb: (open: ViewerWindow[]) => void): void {
  notify = cb
}

export function viewerWindowOpened(tool: ViewerWindow): void {
  if (open.includes(tool)) return
  open = [...open, tool]
  notify(open)
}

export function viewerWindowClosed(tool: ViewerWindow): void {
  if (!open.includes(tool)) return
  open = open.filter((t) => t !== tool)
  notify(open)
}
