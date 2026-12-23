// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { prefersReducedMotion } from '../../lib/reducedMotion'
import { onMicLevel } from './mic-level'

const SPEED = 60
const PITCH = 7
const WIDTH = 2
const ROW = 16
const SWELL_MS = 180
const DOT = 2

export class TraceHeights {
  public readonly heights: number[] = []
  private loudest = 0
  private smooth = 0

  public hear(level: number): void {
    this.loudest = Math.max(this.loudest, level)
  }

  public growTo(count: number): void {
    while (this.heights.length < count) {
      this.smooth += (this.loudest - this.smooth) * (this.loudest > this.smooth ? 0.75 : 0.4)
      this.loudest = 0
      this.heights.push(this.smooth < 0.06 ? DOT : 4 + this.smooth * 12)
    }
  }
}

interface View {
  ms: number
  width: number
  reduced: boolean
}

const travelled = (ms: number, reduced: boolean): number => {
  const px = (ms / 1000) * SPEED
  return reduced ? Math.floor(px / PITCH) * PITCH : px
}

export function eachMark(view: View, heights: readonly number[], draw: (x: number, height: number) => void): void {
  const gone = travelled(view.ms, view.reduced)
  for (let i = Math.floor(gone / PITCH); ; i--) {
    const behind = gone - i * PITCH
    const x = view.width - WIDTH - behind
    if (x < -WIDTH) return
    const age = view.reduced ? 1 : Math.min(1, ((behind / SPEED) * 1000) / SWELL_MS)
    draw(x, DOT + ((heights[i] ?? DOT) - DOT) * (1 - (1 - age) ** 3))
  }
}

export class LevelTrace {
  private readonly pen: CanvasRenderingContext2D
  private readonly marks = new TraceHeights()
  private readonly reduced = prefersReducedMotion()
  private readonly deaf = onMicLevel((level) => this.marks.hear(level))
  private readonly size: ResizeObserver
  private frame: number
  private began: number | null = null
  private ms = 0

  public constructor(private readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d')!
    this.size = new ResizeObserver(([entry]) => {
      const box = entry!.devicePixelContentBoxSize[0]!
      canvas.width = box.inlineSize
      canvas.height = box.blockSize
      this.recolour()
      this.paint()
    })
    this.size.observe(canvas, { box: 'device-pixel-content-box' })
    this.frame = requestAnimationFrame(this.tick)
  }

  public freeze(): void {
    cancelAnimationFrame(this.frame)
    this.deaf()
    this.recolour()
    this.paint()
  }

  public stop(): void {
    cancelAnimationFrame(this.frame)
    this.deaf()
    this.size.disconnect()
  }

  private readonly tick = (now: number): void => {
    this.began ??= now
    this.ms = now - this.began
    const born = Math.floor(travelled(this.ms, this.reduced) / PITCH) + 1
    if (born > this.marks.heights.length) {
      this.marks.growTo(born)
      this.recolour()
    }
    this.paint()
    this.frame = requestAnimationFrame(this.tick)
  }

  private recolour(): void {
    this.pen.fillStyle = getComputedStyle(this.canvas).color
  }

  private paint(): void {
    const { pen, canvas, ms, reduced } = this
    if (!canvas.height) return
    const scale = canvas.height / ROW
    const width = canvas.width / scale
    pen.setTransform(scale, 0, 0, scale, 0, 0)
    pen.clearRect(0, 0, width, ROW)
    pen.beginPath()
    eachMark({ ms, width, reduced }, this.marks.heights, (x, height) => pen.roundRect(x, (ROW - height) / 2, WIDTH, height, WIDTH / 2))
    pen.fill()
  }
}
