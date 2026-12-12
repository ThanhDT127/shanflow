// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState, useSyncExternalStore } from 'react'
import type { TerminalInfo } from '@shared/protocol'
import { Copy, Quote, AskAside } from '../../icons'
import { exitLabel, getTermSelection, subscribeTermHosts } from './termHosts'
import type { MessageKey } from '@shared/i18n'
import { useT } from '../../../i18n'

type Verb = 'copy' | 'quote' | 'aside'

function sourceEnvelope(info: TerminalInfo): string {
  const parts = [`# terminal ${info.name}`, info.cwd]
  if (info.exit) parts.push(exitLabel(info.exit.code))
  return parts.join(' · ')
}

const VERBS: { verb: Exclude<Verb, 'copy'>; label: MessageKey; icon: React.JSX.Element }[] = [
  { verb: 'quote', label: 'files.terminal.va.quote', icon: <Quote /> },
  { verb: 'aside', label: 'files.terminal.va.aside', icon: <AskAside /> }
]

export function TermViewActions({
  info,
  onQuote,
  onAside,
  src,
  onSrc
}: {
  info: TerminalInfo
  onQuote: (text: string) => void
  onAside: (text: string) => void
  src: boolean
  onSrc: (v: boolean) => void
}): React.JSX.Element | null {
  const t = useT()
  const selection = useSyncExternalStore(subscribeTermHosts, () => getTermSelection(info.terminalId))
  const [flash, setFlash] = useState<Verb | null>(null)
  if (!selection.trim()) return null

  const payload = (): string => (src ? `${sourceEnvelope(info)}\n${selection}` : selection)
  const flashVerb = (v: Verb): void => {
    setFlash(v)
    setTimeout(() => setFlash((c) => (c === v ? null : c)), 900)
  }
  const send = { quote: onQuote, aside: onAside }

  return (
    <div className="va term-va" data-va data-va-verbs="copy quote aside" data-va-surface="terminal" onMouseDown={(e) => e.preventDefault()}>
      <button
        className={`va-btn${flash === 'copy' ? ' flash' : ''}`}
        data-va-verb="copy"
        data-tip={t('common.copy')}
        onClick={() => {
          if (navigator.clipboard?.writeText) navigator.clipboard.writeText(payload()).catch(() => {})
          flashVerb('copy')
        }}
      >
        <Copy />
        <span className="va-lbl">{t('common.copy')}</span>
      </button>
      {VERBS.map(({ verb, label, icon }) => (
        <button
          key={verb}
          className={`va-btn${flash === verb ? ' flash' : ''}`}
          data-va-verb={verb}
          data-tip={t(label)}
          onClick={() => {
            send[verb](payload())
            flashVerb(verb)
          }}
        >
          {icon}
          <span className="va-lbl">{t(label)}</span>
        </button>
      ))}
      <button
        className="va-src"
        data-va-src
        aria-pressed={src}
        data-tip={t('files.viewer.includeSource')}
        onClick={() => onSrc(!src)}
      >
        {t('files.terminal.va.source')}
      </button>
    </div>
  )
}
