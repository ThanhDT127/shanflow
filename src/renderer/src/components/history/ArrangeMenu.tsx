// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'
import type { SearchArrange } from '../../store/slices/search'
import { ChevronDown } from '../icons'
import { useDisclosure } from './disclosure'
import type { MessageKey } from '@shared/i18n'
import { useT } from '../../i18n'

const SORT_LABEL: Record<SearchArrange['sort'], MessageKey> = { date: 'chrome.search.newestFirst', alphabet: 'chrome.search.aToZ' }
const GROUP_LABEL: Record<SearchArrange['group'], MessageKey> = { none: 'chrome.sort.none', project: 'chrome.newSession.project' }

export function ArrangeMenu({
  value,
  onChange
}: {
  value: SearchArrange
  onChange: (a: SearchArrange) => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  useDisclosure(rootRef, open, () => setOpen(false))
  const t = useT()

  const radio = (
    label: MessageKey,
    checked: boolean,
    apply: () => void
  ): React.JSX.Element => (
    <button role="menuitemradio" aria-checked={checked} onClick={apply}>
      {t(label)}
    </button>
  )

  return (
    <div className={`dd dd-right${open ? ' open' : ''}`} ref={rootRef}>
      <button
        className="dd-btn"
        aria-haspopup="menu"
        data-tip={t('chrome.search.sortGroup')}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="dd-cur">
          {t(value.group === 'project' ? 'chrome.search.sortByProject' : 'chrome.search.sortOnly', { sort: t(SORT_LABEL[value.sort]) })}
        </span>
        <ChevronDown className="cv" />
      </button>
      {open && (
        <div className="dd-menu" role="menu" aria-label={t('chrome.search.arrange')}>
          <span className="lbl">{t('chrome.sort.label')}</span>
          {radio(SORT_LABEL.date, value.sort === 'date', () => onChange({ ...value, sort: 'date' }))}
          {radio(SORT_LABEL.alphabet, value.sort === 'alphabet', () =>
            onChange({ ...value, sort: 'alphabet' })
          )}
          <div className="dd-sep" />
          <span className="lbl">{t('chrome.search.groupBy')}</span>
          {radio(GROUP_LABEL.none, value.group === 'none', () => onChange({ ...value, group: 'none' }))}
          {radio(GROUP_LABEL.project, value.group === 'project', () =>
            onChange({ ...value, group: 'project' })
          )}
        </div>
      )}
    </div>
  )
}
