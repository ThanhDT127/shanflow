// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect } from 'react'
import { useStore } from '../../../store'

interface OwnSendPorts {
  el(): HTMLElement
  following(): boolean
  viewSeen(): number
}

export function useOwnSend(sessionId: string, ports: OwnSendPorts, sentFrom: (gap: number) => void): void {
  useLayoutEffect(
    () =>
      useStore.subscribe((s, was) => {
        if (s.sends[sessionId] === was.sends[sessionId] || ports.following()) return
        const el = ports.el()
        sentFrom(el.scrollHeight - el.scrollTop - Math.max(el.clientHeight, ports.viewSeen()))
      }),
    [sessionId]
  )
}
