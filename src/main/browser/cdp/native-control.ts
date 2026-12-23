// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Point } from '../../ports'
import type { LayoutMetrics } from './frames'
import { unlessRefused, type Cdp } from './lease'

interface HitNode {
  nodeName: string
  attributes?: string[]
}

export type NativeControl = 'drop-down' | 'file'

export async function nativeControlAt(cdp: Cdp, [x, y]: Point): Promise<NativeControl | undefined> {
  const { cssVisualViewport: view } = await cdp.send<LayoutMetrics>('Page.getLayoutMetrics')
  const at = { x: Math.floor(x + view.pageX), y: Math.floor(y + view.pageY), includeUserAgentShadowDOM: false, ignorePointerEventsNone: false }
  const hit = await unlessRefused(cdp.send<{ backendNodeId?: number }>('DOM.getNodeForLocation', at))
  if (hit?.backendNodeId === undefined) return undefined
  const found = await unlessRefused(cdp.send<{ node?: HitNode }>('DOM.describeNode', { backendNodeId: hit.backendNodeId }))
  const value = attributeReader(found?.node?.attributes ?? [])
  if (found?.node?.nodeName === 'INPUT') return value('type')?.toLowerCase() === 'file' ? 'file' : undefined
  const drawnInPage = value('multiple') !== undefined || Number(value('size') ?? 0) > 1
  return found?.node?.nodeName === 'SELECT' && !drawnInPage ? 'drop-down' : undefined
}

function attributeReader(attributes: string[]): (name: string) => string | undefined {
  return (name) => {
    const i = attributes.findIndex((a, n) => n % 2 === 0 && a === name)
    return i < 0 ? undefined : attributes[i + 1]
  }
}
