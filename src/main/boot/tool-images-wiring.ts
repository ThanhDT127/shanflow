// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { app } from 'electron'
import { join } from 'path'
import { readImageData } from '../allowed-root'
import { ExtensionBrowserNames } from '../browser/chrome/browser-names'
import { ToolImages } from '../history/tool-images'
import type { Ports } from '../ports'
import { imageThumbnail } from '../platform/image-thumbnail'
import { shapeEvents } from '../windows/main-window'

export function wireImages(ports: Pick<Ports, 'chromeExtension' | 'projectStore' | 'sessionStore'>): {
  readImageData: typeof readImageData
  toolImages: ToolImages
  extBrowsers: ExtensionBrowserNames
} {
  const extBrowsers = new ExtensionBrowserNames(ports.chromeExtension, ports.sessionStore, ports.projectStore)
  shapeEvents((e) => extBrowsers.event(e))
  return { readImageData, toolImages: wireToolImages(), extBrowsers }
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
