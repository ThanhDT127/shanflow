// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { nativeImage } from 'electron'

const FIT = { width: 960, height: 640 }

function hasAlpha(bitmap: Buffer): boolean {
  for (let i = 3; i < bitmap.length; i += 4) if (bitmap[i]! < 255) return true
  return false
}

export function imageThumbnail(dataUrl: string): string | null {
  const img = nativeImage.createFromDataURL(dataUrl)
  if (img.isEmpty()) return null
  const { width, height } = img.getSize()
  const scale = Math.min(1, FIT.width / width, FIT.height / height)
  const small = scale < 1 ? img.resize({ width: Math.round(width * scale), height: Math.round(height * scale), quality: 'good' }) : img
  const thumb = hasAlpha(small.toBitmap())
    ? `data:image/png;base64,${small.toPNG().toString('base64')}`
    : `data:image/jpeg;base64,${small.toJPEG(80).toString('base64')}`
  return thumb.length < dataUrl.length * 0.7 ? thumb : null
}
