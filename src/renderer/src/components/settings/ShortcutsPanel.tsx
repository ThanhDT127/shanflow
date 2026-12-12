// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { FilterField } from '../lib/FilterField'
import { CascadeNote, SideLbl } from './controls'
import { isComposing } from '../lib/keyboard'
import { chordLabel, keyText, platform } from '../lib/chords'
import { GROUP_TITLE, searchText, shortcutSections, type ShortcutSection } from './shortcutRows'
import { useT } from '../../i18n'
import { useStore } from '../../store'

function KeyChips({ keys }: { keys: string[] }) {
  return (
    <>
      {keys.map((k, i) => (
        <Fragment key={k}>
          {i > 0 && <span className="sc-sep">·</span>}
          <span className="kbd">{k}</span>
        </Fragment>
      ))}
    </>
  )
}

function Section({ s }: { s: ShortcutSection }) {
  const t = useT()
  return (
    <>
      <SideLbl>{GROUP_TITLE[s.group]}</SideLbl>
      {s.rows.map((r) => (
        <div className="set-row sc-row" key={r.id}>
          <div className="info">
            <b>{r.label}</b>
          </div>
          <div className="ctl">
            <KeyChips keys={r.keys} />
          </div>
        </div>
      ))}
      {s.group === 'browser' && (
        <CascadeNote>
          {t('settings.shortcuts.browserNote', {
            newPage: chordLabel('newInPanel'),
            close: chordLabel('close'),
            slots: chordLabel('rail.slots'),
            recent: chordLabel('recent')
          })}
        </CascadeNote>
      )}
    </>
  )
}

export function ShortcutsPanel({ active }: { active: boolean }) {
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const request = useStore((s) => s.settingsRequest)
  const t = useT()
  const sections = useMemo(() => shortcutSections(platform(), keyText, t), [t])
  const q = searchText(query)

  useEffect(() => {
    if (active) inputRef.current?.focus()
  }, [active, request])

  const visible = sections
    .map((s) => ({ ...s, rows: s.rows.filter((r) => r.hay.includes(q)) }))
    .filter((s) => s.rows.length > 0)

  return (
    <>
      <FilterField
        icon
        className="sc-search"
        ref={inputRef}
        onClear={() => setQuery('')}
        placeholder={t('settings.shortcuts.filterHint', { chord: chordLabel('palette') })}
        aria-label={t('settings.shortcuts.filter')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && query && !isComposing(e)) {
            e.preventDefault()
            e.stopPropagation()
            setQuery('')
          }
        }}
      />

      {visible.map((s) => (
        <Section key={s.group} s={s} />
      ))}

      {visible.length === 0 && <p className="sc-empty">{t('settings.shortcuts.noMatch', { q: query.trim() })}</p>}
      {!q && <CascadeNote>{t('settings.shortcuts.fixed')}</CascadeNote>}
    </>
  )
}
