// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { RequestHost, RequestsUnread } from '@shared/protocol'
import { useStore } from '../../store'
import { prHost } from '../review/reviewLogic'
import { useT } from '../../i18n'

const WHY_KEY = {
  'no-tool': 'chrome.requests.noTool',
  'signed-out': 'chrome.requests.signedOut',
  offline: 'chrome.requests.offline'
} as const satisfies Record<RequestsUnread, string>

export function UnreadWhy({ host }: { host: RequestHost }) {
  const why = useStore((s) => s.createdRequests.unread[host])
  const t = useT()
  return why ? <div className="rq-why">{t(WHY_KEY[why], prHost(host === 'gitlab'))}</div> : null
}
