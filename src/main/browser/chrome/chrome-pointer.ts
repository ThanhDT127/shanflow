// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { GLIDE_BASE_MS, GLIDE_MAX_MS, GLIDE_MS_PER_PX, PRESS_DIP_MS } from '@shared/cursor-motion'
import type { Point } from '../../ports'
import { sleep } from '../abort'
import type { Cdp } from '../cdp/lease'

const WORLD = 'shanflow-pointer'
const DART = 'M3.8 3.8 16.6 8.3 10.6 10.6 8.3 16.6z'

const CSS = `
.hand { position: absolute; left: 0; top: 0; opacity: 0; transition-property: transform, opacity;
  transition-timing-function: cubic-bezier(0.3, 0.7, 0.2, 1), ease; transition-duration: 0ms, 160ms; }
.hand.shown { opacity: 1; }
.hand svg { position: absolute; left: -3px; top: -3px; width: 20px; height: 20px; overflow: visible;
  filter: drop-shadow(0 1px 1.5px rgba(0, 0, 0, 0.28)) drop-shadow(0 0 6px rgba(58, 131, 247, 0.9)) drop-shadow(0 0 15px rgba(58, 131, 247, 0.48));
  transition: transform 90ms ease-out; transform-origin: 3px 3px; }
.hand path { stroke-linejoin: round; }
.hand .key { fill: #ffffff; stroke: #ffffff; stroke-width: 4.6; }
.hand .ink { fill: #15181d; stroke: #15181d; stroke-width: 1.6; }
.hand.down svg { transform: scale(0.88); }
.ring { position: absolute; width: 26px; height: 26px; margin: -13px 0 0 -13px; border-radius: 50%;
  border: 2px solid rgba(21, 24, 29, 0.55); box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.75); animation: ring 380ms ease-out forwards; }
@keyframes ring { from { transform: scale(0.25); opacity: 1; } to { transform: scale(1); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .hand, .hand svg { transition: none; } .ring { display: none; } }
`

const HOST_STYLE: ReadonlyArray<readonly [string, string]> = [
  ['all', 'initial'],
  ['display', 'block'],
  ['position', 'fixed'],
  ['inset', '0'],
  ['width', '100%'],
  ['height', '100%'],
  ['margin', '0'],
  ['padding', '0'],
  ['border', '0'],
  ['background', 'transparent'],
  ['overflow', 'hidden'],
  ['pointer-events', 'none'],
  ['z-index', '2147483647'],
  ['opacity', '1'],
  ['visibility', 'visible'],
  ['transition', 'opacity 160ms ease']
]

export interface TabPointer {
  at: Point | null
  taken: boolean
}

export class TabPointers {
  private readonly byTab = new Map<number, TabPointer>()

  public of(tabId: number): TabPointer {
    const pointer = this.byTab.get(tabId) ?? { at: null, taken: false }
    this.byTab.set(tabId, pointer)
    return pointer
  }

  public forget(tabId: number): void {
    this.byTab.delete(tabId)
  }
}

const PAGE_FN = `function (cmd, x, y, press, look) {
  const TAG = 'shanflow-pointer'
  const hosts = () => Array.from(document.querySelectorAll(TAG))
  if (cmd === 'hide' || cmd === 'show') {
    for (const h of hosts()) h.style.setProperty('visibility', cmd === 'hide' ? 'hidden' : 'visible', 'important')
    return hosts().length > 0
  }
  const drop = (q) => {
    if (globalThis.__shanflowPointer === q) globalThis.__shanflowPointer = undefined
    if (q.away) removeEventListener('pointermove', q.away, true)
    q.host.style.setProperty('opacity', '0', 'important')
    setTimeout(() => q.host.remove(), 200)
  }
  if (cmd === 'taken') {
    const taken = globalThis.__shanflowTaken === true
    globalThis.__shanflowTaken = false
    return taken
  }
  if (cmd === 'gone') {
    const q = globalThis.__shanflowPointer
    if (q) drop(q)
    for (const h of hosts()) drop({ host: h })
    return true
  }
  const [base, perPx, max, dip, dart, css, hostStyle] = look
  let p = globalThis.__shanflowPointer
  const fresh = !p || !p.host.isConnected
  if (fresh) {
    for (const h of hosts()) drop({ host: h })
    const host = document.createElement(TAG)
    for (const [k, v] of hostStyle) host.style.setProperty(k, v, 'important')
    host.popover = 'manual'
    const root = host.attachShadow({ mode: 'closed' })
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(css)
    root.adoptedStyleSheets = [sheet]
    const NS = 'http://www.w3.org/2000/svg'
    const hand = document.createElement('div')
    hand.className = 'hand'
    const svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('viewBox', '0 0 20 20')
    for (const cls of ['key', 'ink']) {
      const path = document.createElementNS(NS, 'path')
      path.setAttribute('class', cls)
      path.setAttribute('d', dart)
      svg.append(path)
    }
    hand.append(svg)
    root.append(hand)
    document.documentElement.append(host)
    try { host.showPopover() } catch {}
    const q = { host, root, hand, at: null }
    q.away = (e) => {
      if (!q.at || !(e.movementX || e.movementY) || Math.hypot(e.clientX - q.at.x, e.clientY - q.at.y) <= 2) return
      globalThis.__shanflowTaken = true
      drop(q)
    }
    addEventListener('pointermove', q.away, true)
    p = globalThis.__shanflowPointer = q
  }
  const place = (to, ms) => {
    p.at = to
    p.hand.style.transitionDuration = ms + 'ms, 160ms'
    p.hand.style.transform = 'translate(' + to.x + 'px, ' + to.y + 'px)'
    p.hand.classList.add('shown')
  }
  if (cmd === 'rest') {
    if (fresh) place(x == null ? { x: innerWidth / 2, y: innerHeight / 2 } : { x, y }, 0)
    return 0
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ms = !p.at || reduced || document.hidden ? 0 : Math.min(max, base + perPx * Math.hypot(x - p.at.x, y - p.at.y))
  place({ x, y }, ms)
  const me = p
  if (press) setTimeout(() => {
    me.hand.classList.add('down')
    setTimeout(() => me.hand.classList.remove('down'), dip)
    if (reduced) return
    const ring = document.createElement('div')
    ring.className = 'ring'
    ring.style.left = x + 'px'
    ring.style.top = y + 'px'
    ring.addEventListener('animationend', () => ring.remove())
    me.root.append(ring)
  }, ms)
  return ms
}`

const LOOK = [GLIDE_BASE_MS, GLIDE_MS_PER_PX, GLIDE_MAX_MS, PRESS_DIP_MS, DART, CSS, HOST_STYLE]

async function inWorld(cdp: Cdp, args: readonly unknown[]): Promise<unknown> {
  const tree = await cdp.send<{ frameTree: { frame: { id: string } } }>('Page.getFrameTree')
  const world = await cdp.send<{ executionContextId: number }>('Page.createIsolatedWorld', { frameId: tree.frameTree.frame.id, worldName: WORLD })
  const out = await cdp.send<{ result: { value?: unknown } }>('Runtime.callFunctionOn', {
    functionDeclaration: PAGE_FN,
    executionContextId: world.executionContextId,
    arguments: args.map((value) => ({ value })),
    returnByValue: true
  })
  return out.result.value
}

export async function pointTo(op: { cdp: Cdp; signal: AbortSignal; pointer: TabPointer }, [x, y]: Point, press: boolean): Promise<void> {
  op.pointer.at = [x, y]
  op.pointer.taken = false
  const ms = await inWorld(op.cdp, ['move', x, y, press, LOOK]).catch(() => 0)
  if (typeof ms === 'number' && ms > 0) await sleep(ms, op.signal)
}

export async function showPointer(cdp: Cdp, pointer: TabPointer): Promise<void> {
  const [x, y] = pointer.at ?? [null, null]
  await inWorld(cdp, ['rest', x, y, false, LOOK]).catch(() => {})
}

export async function userTookOver(cdp: Cdp): Promise<boolean> {
  return (await inWorld(cdp, ['taken']).catch(() => false)) === true
}

export async function unseen<T>(cdp: Cdp, capture: () => Promise<T>): Promise<T> {
  const hidden = await inWorld(cdp, ['hide']).catch(() => false)
  try {
    return await capture()
  } finally {
    if (hidden === true) await inWorld(cdp, ['show']).catch(() => {})
  }
}

export async function letGo(cdp: Cdp): Promise<void> {
  await inWorld(cdp, ['gone']).catch(() => {})
}
