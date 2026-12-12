// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect } from 'react'
import { useStore, relTime } from '../store'
import { shownStatuses } from '../store/session-status'
import { dotClass } from './lib/presence'
import { MarkdownText } from './thread'
import { trace } from './lib/trace'
import { keyText } from './lib/chords'
import { FactDot } from './lib/FactDot'
import { useT } from '../i18n'
import { Button } from './controls'

const log = trace('app')

export function FocusedConversation() {
  const activeId = useStore((s) => s.activeId)
  const peerId = useStore((s) => s.focusedPeerId)
  const sessions = useStore((s) => s.sessions)
  const projects = useStore((s) => s.projects)
  const statuses = useStore(shownStatuses)
  const chatHistory = useStore((s) => s.chatHistory)
  const closeFocusedConv = useStore((s) => s.closeFocusedConv)
  const openSession = useStore((s) => s.openSession)
  const t = useT()

  useEffect(() => {
    log(peerId ? 'focused-conv-open' : 'focused-conv-close', { peerId })
  }, [peerId])

  if (!peerId || !activeId) return null

  const messages = chatHistory[`${activeId}::${peerId}`] ?? []
  const peer = sessions.find((s) => s.id === peerId)
  const title = peer?.title ?? t('chrome.messages.unknown')
  const status = statuses[peerId] ?? 'idle'
  const projName = projects.find((p) => p.id === peer?.projectId)?.name ?? ''

  return (
    <div
      className="focused-conv-overlay"
      onClick={(e) => e.target === e.currentTarget && closeFocusedConv()}
    >
      <div className="focused-conv" role="dialog" aria-label={t('chrome.conv.history')}>
        <div className="chat-view">
          <div className="cv-head">
            <div className="ava">{title.charAt(0).toUpperCase()}</div>
            <div className="hmeta">
              <div className="hname">
                <span>{title}</span>
                <span className={`s-dot ${dotClass(status)}`} />
              </div>
              {projName && (
                <div className="hsub">
                  <span className="proj">{projName}</span>
                </div>
              )}
            </div>
            <div className="hact">
              <Button
                variant="ghost"
                data-tip={t('chrome.conv.openThread')}
                onClick={() => {
                  closeFocusedConv()
                  openSession(peerId)
                }}
              >
                {t('chrome.conv.openSession')}
                <svg
                  style={{ width: 13, height: 13, verticalAlign: -2, marginLeft: 4 }}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.9}
                  viewBox="0 0 24 24"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Button>
              <Button variant="primary" onClick={closeFocusedConv}>
                {t('common.done')} <kbd className="kbd">{keyText({ key: 'Escape' })}</kbd>
              </Button>
            </div>
          </div>

          <div className="cv-scroll">
            <div className="cv-inner">
              {messages.length === 0 ? (
                <div className="ov-empty">{t('chrome.conv.noMessages')}</div>
              ) : (
                messages.map((m, i) => (
                  <div key={i} className={`cmsg ${m.mine ? 'out' : 'in'}`}>
                    <div className="cm-meta">
                      <b>{m.fromTitle}</b>
                      <FactDot />
                      {relTime(new Date(m.at).getTime())}
                    </div>
                    <div className="cm-bubble">
                      {m.title && <div className="cm-title">{m.title}</div>}
                      <MarkdownText text={m.text} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="cv-note">
            <svg fill="none" stroke="currentColor" strokeWidth={1.7} viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5M12 8h.01" />
            </svg>
            {t('chrome.conv.note')}
          </div>
        </div>
      </div>
    </div>
  )
}
