// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export function pageUserAgent(electronUserAgent: string): string {
  return electronUserAgent.replace(/ Electron\/\S+/, '').replace(/(Chrome\/\d+)\S*/, '$1.0.0.0')
}
