// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createHash } from 'crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, unlinkSync, writeFileSync } from 'fs'
import { readFile } from 'fs/promises'
import { join } from 'path'
import type { ActionCard, AgentEvent, HistoryItem, HistoryPage } from '@shared/protocol'

export type Thumbnailer = (dataUrl: string) => string | null

const SHRINK_FROM = 64 * 1024
const THUMB_TTL_MS = 60 * 24 * 3600 * 1000

const keyOf = (dataUrl: string): string => createHash('sha1').update(dataUrl).digest('hex')
const yieldTurn = (): Promise<void> => new Promise((r) => setImmediate(r))

export class ToolImages {
  public constructor(
    private readonly thumbnail: Thumbnailer,
    private readonly dirs: { thumbDir: string; fullDir: string },
    private readonly now: () => number = Date.now
  ) {}

  public open(): void {
    rmSync(this.dirs.fullDir, { recursive: true, force: true })
    mkdirSync(this.dirs.fullDir, { recursive: true })
    mkdirSync(this.dirs.thumbDir, { recursive: true })
    for (const f of readdirSync(this.dirs.thumbDir)) {
      const p = join(this.dirs.thumbDir, f)
      if (this.now() - statSync(p).mtimeMs > THUMB_TTL_MS) unlinkSync(p)
    }
  }

  public async full(key: string): Promise<string | null> {
    if (!/^[0-9a-f]{40}$/.test(key)) return null
    return readFile(join(this.dirs.fullDir, key), 'utf8').catch(() => null)
  }

  public card(card: ActionCard): ActionCard {
    if (!card.images?.length || card.tool === 'ImageGeneration' || card.imageKeys) return card
    const keys: string[] = []
    const images = card.images.map((src) => {
      const thumb = this.shrink(src)
      keys.push(thumb ? thumb.key : '')
      return thumb ? thumb.src : src
    })
    return keys.some(Boolean) ? { ...card, images, imageKeys: keys } : card
  }

  public async page(page: HistoryPage): Promise<HistoryPage> {
    return { ...page, items: await this.items(page.items) }
  }

  public async items(items: HistoryItem[]): Promise<HistoryItem[]> {
    const out: HistoryItem[] = []
    for (const it of items) {
      if (it.kind !== 'action' || !it.card.images?.length) {
        out.push(it)
        continue
      }
      out.push({ ...it, card: this.card(it.card) })
      await yieldTurn()
    }
    return out
  }

  public event(event: AgentEvent): AgentEvent {
    if (event.type === 'action.updated' && event.images?.length && !event.imageKeys) {
      const card = this.card({ images: event.images } as ActionCard)
      return card.imageKeys ? { ...event, images: card.images ?? event.images, imageKeys: card.imageKeys } : event
    }
    if (event.type === 'action.started' && event.action.images?.length) return { ...event, action: this.card(event.action) }
    return event
  }

  private shrink(src: string): { src: string; key: string } | null {
    if (src.length < SHRINK_FROM || !src.startsWith('data:image/')) return null
    const key = keyOf(src)
    const thumbFile = join(this.dirs.thumbDir, key)
    const fullFile = join(this.dirs.fullDir, key)
    let thumb = existsSync(thumbFile) ? readFileSync(thumbFile, 'utf8') : null
    if (thumb === null) {
      thumb = this.thumbnail(src)
      if (thumb === null) return null
      writeFileSync(thumbFile, thumb)
    }
    if (!existsSync(fullFile)) writeFileSync(fullFile, src)
    return { src: thumb, key }
  }
}
