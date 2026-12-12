// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { app } from 'electron'
import { join } from 'path'
import { readImageData } from '../allowed-root'
import { ToolImages } from '../history/tool-images'
import { imageThumbnail } from '../platform/image-thumbnail'
import { shapeEvents } from '../windows/main-window'

export function wireImages(): { readImageData: typeof readImageData; toolImages: ToolImages } {
  return { readImageData, toolImages: wireToolImages() }
}

function wireToolImages(): ToolImages {
  const images = new ToolImages(imageThumbnail, {
    thumbDir: join(app.getPath('userData'), 'image-thumbs'),
    fullDir: join(app.getPath('userData'), 'image-full')
  })
  images.open()
  shapeEvents((e) => images.event(e))
  return images
}
