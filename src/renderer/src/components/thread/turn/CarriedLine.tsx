// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { AgentEngine, CarriedEntry, CarriedFrom } from '@shared/protocol'
import { ENGINE_NAME } from '@shared/codex'
import { useStore, type ThreadItem } from '../../../store'
import { MarkdownText } from '../MarkdownText'
import { useThreadSession } from '../thread-engine'
import { CompactChevron } from './CompactionDivider'
import { Facts } from '../../lib/FactDot'
import type { MessageKey } from '@shared/i18n'
import { getT, useT } from '../../../i18n'

type CarriedItem = Extract<ThreadItem, { role: 'carried' }>

const LEFT_OUT: Record<AgentEngine, MessageKey> = {
  claude: 'thread.carried.leftOut.claude',
  codex: 'thread.carried.leftOut.codex',
  antigravity: 'thread.carried.leftOut.antigravity'
}

const turns = (n: number): string => getT()('thread.carried.turns', { count: n })

export function carriedAmount(entries: CarriedEntry[], facts: CarriedFrom | undefined): string {
  const t = getT()
  if (!facts) return turns(entries.filter((e) => e.kind === 'prompt').length)
  const amount = facts.summary ? t('thread.carried.summaryPlus', { turns: turns(facts.turns) }) : turns(facts.turns)
  return facts.omitted ? `${amount} · ${t('thread.carried.omitted', { count: facts.omitted })}` : amount
}

export function withGap(entries: CarriedEntry[], omitted: number): CarriedEntry[] {
  if (!omitted || entries.some((e) => e.kind === 'gap')) return entries
  const at = entries[0]?.kind === 'summary' ? 1 : 0
  return [...entries.slice(0, at), { kind: 'gap', count: omitted }, ...entries.slice(at)]
}

const SHOWN_CHARS = 6_000

const sizeOf = (entry: CarriedEntry): number => (entry.kind === 'gap' ? 0 : entry.text.length + (entry.kind === 'tool' ? (entry.body?.length ?? 0) : 0))

export function firstShown(entries: CarriedEntry[], chars: number): number {
  let at = entries.length
  let used = 0
  while (at > 0) {
    const next = used + sizeOf(entries[at - 1]!)
    if (next > chars && at < entries.length) break
    used = next
    at--
  }
  return at
}

function Entry({ entry }: { entry: CarriedEntry }) {
  const t = useT()
  switch (entry.kind) {
    case 'prompt':
      return <div className="u">{entry.text}</div>
    case 'answer':
      return (
        <div className="a">
          <MarkdownText text={entry.text} />
        </div>
      )
    case 'tool':
      return (
        <div className="tl">
          {entry.text}
          {entry.body && <pre>{entry.body}</pre>}
        </div>
      )
    case 'summary':
      return (
        <div className="sum">
          <b>{t('thread.carried.summary')}</b>
        </div>
      )
    case 'gap':
      return <div className="gap">{t(entry.steps ? 'thread.carried.gapSteps' : 'thread.carried.gap', { count: entry.count })}</div>
  }
}

function FromRow({ facts }: { facts: CarriedFrom }) {
  const source = useStore((s) => s.sessions.find((x) => x.id === facts.sessionId) ?? s.archivedSessions.find((x) => x.id === facts.sessionId))
  const openSearchHit = useStore((s) => s.openSearchHit)
  const t = useT()
  return (
    <>
      <dt>{t('thread.carried.from')}</dt>
      <dd>
        {source ? (
          <button type="button" className="cf-link" onClick={() => void openSearchHit(source.id)}>
            {source.title}
          </button>
        ) : (
          facts.title
        )}
      </dd>
    </>
  )
}

export function CarriedLine({ item }: { item: CarriedItem }) {
  const t = useT()
  const sessionId = useThreadSession()
  const facts = useStore((s) => s.sessions.find((x) => x.id === sessionId)?.carried)
  const [open, setOpen] = useState(false)
  const [chars, setChars] = useState(SHOWN_CHARS)
  const entries = withGap(item.entries, facts?.omitted ?? 0)
  const from = firstShown(entries, chars)
  return (
    <>
      <button type="button" className={`compact-mark is-carried${open ? ' is-open' : ''}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="cm-t">
          <span className="cm-w">{t('thread.carried.title', { engine: ENGINE_NAME[item.from] })}</span>
          <span className="cm-sep" />
          <span className="cm-n">
            <span>
              <Facts text={carriedAmount(item.entries, facts)} />
            </span>
          </span>
          <CompactChevron />
        </span>
      </button>
      {open && (
        <div className="compact-sum carry">
          <div className="cs-body">
            <dl className="cf">
              {facts && <FromRow facts={facts} />}
              <dt>{t('thread.carried.leftOut')}</dt>
              <dd>
                <Facts text={t(LEFT_OUT[item.from])} />
              </dd>
            </dl>
            <div className="ct">
              {from > 0 && (
                <button type="button" className="more" onClick={() => setChars((c) => c + SHOWN_CHARS)}>
                  {t('thread.carried.earlier')}
                </button>
              )}
              {entries.slice(from).map((entry, i) => (
                <Entry key={from + i} entry={entry} />
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
