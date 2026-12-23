// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { CreatedRequest, RequestState } from '@shared/protocol'
import { useStore } from '../../store'
import { useNow } from '../lib/useNow'
import { isJustNow, relTime } from '../lib/rel-time'
import { prHost } from '../review/reviewLogic'
import { useT } from '../../i18n'
import { ChatGlyph, OutGlyph, StateGlyph } from './glyphs'

const WEEK_MS = 7 * 24 * 60 * 60_000
const STATE_KEY = {
  open: 'chrome.requests.open',
  draft: 'chrome.requests.draft',
  merged: 'chrome.requests.merged',
  closed: 'chrome.requests.closed'
} as const satisfies Record<RequestState, string>

function createdWhen(t: ReturnType<typeof useT>, at: number, now: number): string {
  if (isJustNow(at, now)) return t('chrome.time.justNow')
  return now - at < WEEK_MS ? t('chrome.time.ago', { time: relTime(at, now) }) : t.date(at, { month: 'short', day: 'numeric' })
}

const repoOf = (url: string): string => url.replace(/^https?:\/\//, '').replace(/\/(?:pull|(?:-\/)?merge_requests)\/\d+$/, '')

export function RequestRow({ request: r, onSession }: { request: CreatedRequest; onSession?: (() => void) | undefined }) {
  const now = useNow()
  const t = useT()
  const sessionName = useStore((s) => onSession && (s.sessions.find((x) => x.id === r.sessionId) ?? s.archivedSessions.find((x) => x.id === r.sessionId))?.title)
  const openSearchHit = useStore((s) => s.openSearchHit)
  const number = `${r.host === 'gitlab' ? '!' : '#'}${r.number}`
  const title = r.title ?? t('chrome.requests.unnamed', { ...prHost(r.host === 'gitlab'), number })
  const state = r.state && t(STATE_KEY[r.state])
  const when = createdWhen(t, r.createdAt, now)
  return (
    <div className="rq">
      <StateGlyph state={r.state} />
      <div className="rq-b">
        <div className="rq-l1">
          <a
            className="rq-t"
            href={r.url}
            target="_blank"
            rel="noreferrer"
            aria-label={state ? `${title}, ${number}, ${state}` : title}
            {...(r.title ? { 'data-tip': title, 'data-tip-cut': '' } : { 'data-tip': r.url })}
          >
            {title}
          </a>
          <OutGlyph />
        </div>
        <div className="rq-l2">
          {state ? (
            <span>
              {number} · <span className="rq-st">{state}</span> · {when}
            </span>
          ) : (
            <>
              <span className="rq-where">{repoOf(r.url)}</span>
              <span className="rq-at"> · {when}</span>
            </>
          )}
          {sessionName && (
            <button
              type="button"
              className="rq-ses"
              aria-label={t('chrome.requests.openSession', { name: sessionName })}
              data-tip={t('chrome.requests.openSession', { name: sessionName })}
              onClick={() => {
                onSession!()
                void openSearchHit(r.sessionId)
              }}
            >
              <ChatGlyph />
              <span>{sessionName}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
