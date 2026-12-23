// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactElement } from 'react'
import type { ThreadItem } from '../../../store'
import { MdImage } from '../prose/MdImage'

type Generated = { id: string; alt: string } & ({ path: string } | { src: string })

export function generatedImages(items: ThreadItem[]): Generated[] {
  return items.flatMap((it): Generated[] => {
    if (it.role !== 'action' || it.card.seat !== 'image' || it.card.status !== 'done') return []
    const alt = it.card.subtitle
    if (it.output) return [{ id: it.id, alt, path: it.output }]
    const src = it.card.images?.[0]
    return src ? [{ id: it.id, alt, src }] : []
  })
}

const picture = (img: Generated): ReactElement => (
  <div key={`pic:${img.id}`} className="turn-images">
    {'path' in img ? <MdImage src={img.path} alt={img.alt} /> : <img className="md-img" src={img.src} alt={img.alt} />}
  </div>
)

export function withTurnImages(nodes: ReactElement[], items: ThreadItem[], live: boolean): ReactElement[] {
  const images = generatedImages(items)
  if (!images.length) return nodes
  if (!live) return [...nodes, ...images.map(picture)]
  const out = [...nodes]
  for (const img of images) {
    const at = out.findIndex((n) => n.key === img.id)
    if (at >= 0) out.splice(at + 1, 0, picture(img))
  }
  return out
}
