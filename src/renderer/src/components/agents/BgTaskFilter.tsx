// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { RosterFilter, Species } from '../../tasks/roster-view'
import { FilterIcon } from './bgGlyphs'
import type { MessageKey } from '@shared/i18n'
import { trace } from '../lib/trace'
import { useT } from '../../i18n'

const log = trace('tasks')

const SPECIES: { id: Species; label: MessageKey }[] = [
  { id: 'agent', label: 'schedules.bg.filter.agents' },
  { id: 'command', label: 'schedules.bg.filter.commands' },
  { id: 'monitor', label: 'schedules.bg.filter.monitors' },
  { id: 'workflow', label: 'schedules.bg.filter.workflows' }
]

export function BgTaskFilter({
  active,
  onPick
}: {
  active: Set<Species>
  onPick: (id: RosterFilter) => void
}) {
  const t = useT()
  const pick = (id: RosterFilter): void => {
    log('roster.filter', { filter: id })
    onPick(id)
  }
  const chip = (id: RosterFilter, label: string, on: boolean): React.JSX.Element => (
    <button
      key={id}
      className={`bt-fchip${on ? ' cur' : ''}`}
      aria-pressed={on}
      aria-label={label}
      data-tip={label}
      onClick={() => pick(id)}
    >
      <FilterIcon filter={id} />
    </button>
  )

  return (
    <div className="bt-filter" role="group" aria-label={t('schedules.bg.filter.label')}>
      {chip('all', t('schedules.insights.all'), active.size === 0)}
      <span className="bt-fsep" aria-hidden="true" />
      {SPECIES.map((s) => chip(s.id, t(s.label), active.has(s.id)))}
    </div>
  )
}
