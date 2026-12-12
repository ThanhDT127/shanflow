// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect, useState, type RefObject } from 'react'

export type YieldStep = 0 | 1 | 2

export function fitStep(fits: (step: YieldStep) => boolean): YieldStep {
  if (fits(0)) return 0
  return fits(1) ? 1 : 2
}

function show(el: HTMLElement, step: YieldStep): void {
  el.classList.toggle('y1', step === 1)
  el.classList.toggle('y2', step === 2)
}

export function useHeadYield(head: RefObject<HTMLDivElement | null>, facts: string): YieldStep {
  const [step, setStep] = useState<YieldStep>(0)
  useLayoutEffect(() => {
    const el = head.current!
    const measure = (): void => {
      el.classList.add('dh-measure')
      const s = fitStep((i) => (show(el, i), el.scrollWidth <= el.clientWidth))
      el.classList.remove('dh-measure')
      show(el, s)
      setStep(s)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    const chip = el.querySelector('.scope-btn, .tm-scope')
    if (chip) ro.observe(chip)
    return () => ro.disconnect()
  }, [head, facts])
  return step
}
