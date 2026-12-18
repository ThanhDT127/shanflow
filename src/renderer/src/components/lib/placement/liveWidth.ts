// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export type LiveTarget = [el: HTMLElement | null, prop: string, value: (px: number, was: string) => string]

export function liveWidth(targets: () => LiveTarget[]): (px: number | null) => void {
  let held: { el: HTMLElement; prop: string; value: LiveTarget[2]; was: string }[] | null = null
  return (px) => {
    if (px == null) {
      held?.forEach((t) => t.el.style.setProperty(t.prop, t.was))
      held = null
      return
    }
    held ??= targets().flatMap(([el, prop, value]) => (el ? [{ el, prop, value, was: el.style.getPropertyValue(prop) }] : []))
    for (const t of held) t.el.style.setProperty(t.prop, t.value(px, t.was))
  }
}
