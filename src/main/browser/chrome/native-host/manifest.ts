// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { extensionOrigins, NATIVE_HOST_NAME } from '../extension-ids'

export function hostManifest(launcherPath: string): string {
  const manifest = {
    name: NATIVE_HOST_NAME,
    description: 'ShanFlow browser helper',
    path: launcherPath,
    type: 'stdio',
    allowed_origins: extensionOrigins()
  }
  return `${JSON.stringify(manifest, null, 2)}\n`
}
