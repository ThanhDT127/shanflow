// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef } from 'react'

const api = window.api

export type Wanted = () => boolean

export function useStart() {
  const current = useRef<object | null>(null)

  const start = (steps: (wanted: Wanted) => Promise<void>): Promise<void> => {
    const mine = {}
    current.current = mine
    const wanted = (): boolean => current.current === mine
    return steps(wanted).finally(() => {
      if (wanted()) current.current = null
    })
  }

  const callOff = (): boolean => {
    if (!current.current) return false
    current.current = null
    void api.cancelDictation()
    return true
  }

  return { start, callOff }
}
