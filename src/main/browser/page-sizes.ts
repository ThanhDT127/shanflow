// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { BROWSER_SIZE_RANGE, BROWSER_VIEWPORTS, type BrowserSizeChoice, type BrowserViewport } from '@shared/protocol'
import type { PageBook } from './page-book'

function userSize(size: BrowserSizeChoice): BrowserViewport | null {
  if (size === null) return null
  if (typeof size === 'string') return { ...BROWSER_VIEWPORTS[size], preset: size }
  const side = (n: number | undefined): number => Math.min(BROWSER_SIZE_RANGE.max, Math.max(BROWSER_SIZE_RANGE.min, Math.round(n ?? 0)))
  const preset = size.preset && size.preset in BROWSER_VIEWPORTS ? { preset: size.preset } : {}
  return { width: side(size.width), height: side(size.height), ...preset }
}

export class PageSizes {
  private readonly sizeBefore = new Map<string, BrowserViewport | null>()

  public constructor(
    private readonly book: Pick<PageBook, 'find' | 'pages' | 'patch'>,
    private readonly publish: (sessionId: string) => void
  ) {}

  public user(pageId: string, size: BrowserSizeChoice): void {
    const page = this.book.find(pageId)
    if (!page || page.control === 'agent') return
    this.sizeBefore.delete(pageId)
    this.set(pageId, userSize(size))
  }

  public agent(pageId: string, viewport: BrowserViewport | null): void {
    const page = this.book.find(pageId)
    if (!page) return
    if (!this.sizeBefore.has(pageId)) this.sizeBefore.set(pageId, page.viewport)
    this.set(pageId, viewport)
  }

  public restore(sessionId: string): void {
    const sized = this.book.pages(sessionId).filter((p) => this.sizeBefore.has(p.id))
    for (const page of sized) {
      this.book.patch(page, { viewport: this.sizeBefore.get(page.id) ?? null })
      this.sizeBefore.delete(page.id)
    }
    if (sized.length > 0) this.publish(sessionId)
  }

  public forget(pageId: string): void {
    this.sizeBefore.delete(pageId)
  }

  private set(pageId: string, viewport: BrowserViewport | null): void {
    const page = this.book.find(pageId)
    if (!page) return
    this.book.patch(page, { viewport })
    this.publish(page.sessionId)
  }
}
