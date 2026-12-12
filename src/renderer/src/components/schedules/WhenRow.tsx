// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ScheduleWhen } from '@shared/protocol'
import { whenPhrase } from './when-phrase'
import { DateField } from './DateField'
import { Select } from '../controls'
import { HowOftenMenu } from './HowOftenMenu'
import { MonthDayField } from './MonthDayField'
import { TimeField } from './TimeField'
import { Facts } from '../lib/FactDot'
import { useT } from '../../i18n'
import { intervalLabel, intervalsFor, weekDays, weekStart, type Echo, type WhenFields } from './when-form'

interface FieldProps {
  fields: WhenFields
  onFields: (fields: WhenFields) => void
}

interface RowProps extends FieldProps {
  inSession: boolean
  now: number
}

function Days({ fields, onFields }: FieldProps) {
  const t = useT()
  const flip = (day: number): void => {
    const on = fields.days.includes(day)
    if (on && fields.days.length === 1) return
    onFields({ ...fields, days: on ? fields.days.filter((d) => d !== day) : [...fields.days, day].sort((a, b) => a - b) })
  }
  return (
    <span className="days" role="group" aria-label={t('schedules.when.days')}>
      {weekDays(weekStart()).map((w) => (
        <button key={w.day} type="button" className={fields.days.includes(w.day) ? 'on' : undefined} aria-pressed={fields.days.includes(w.day)} aria-label={w.long} data-tip={w.long} onClick={() => flip(w.day)}>
          {w.short}
        </button>
      ))}
    </span>
  )
}

function ChoiceField({ fields, onFields, inSession, now }: RowProps) {
  const t = useT()
  const time = (date: string | null) => (
    <>
      <span className="sf-at">{t('schedules.when.at')}</span>
      <TimeField time={fields.time} date={date} now={now} onTime={(t) => onFields({ ...fields, time: t })} />
    </>
  )
  switch (fields.choice) {
    case 'once':
      return (
        <>
          <DateField date={fields.date} now={now} onDate={(date) => onFields({ ...fields, date })} />
          {time(fields.date)}
        </>
      )
    case 'every':
      return (
        <Select
          ariaLabel={t('schedules.when.interval')}
          value={String(fields.minutes)}
          tip={t(inSession ? 'schedules.when.shortestSession' : 'schedules.when.shortestNew')}
          options={intervalsFor(inSession).map((m) => ({
            value: String(m),
            label: intervalLabel(m)
          }))}
          onChange={(v) => onFields({ ...fields, minutes: Number(v) })}
        />
      )
    case 'weekly':
    case 'biweekly':
      return (
        <>
          <Days fields={fields} onFields={onFields} />
          {time(null)}
        </>
      )
    case 'monthly':
      return (
        <>
          <MonthDayField mday={fields.mday} onDay={(mday) => onFields({ ...fields, mday })} />
          {time(null)}
        </>
      )
    case 'daily':
    case 'weekdays':
      return time(null)
    default:
      return null
  }
}

export function WhenRow({ fields, onFields, inSession, now, kept, echo }: RowProps & { kept: ScheduleWhen; echo: Echo | null }) {
  const t = useT()
  return (
    <>
      {fields.choice === 'custom' ? (
        <div className="custom" data-tip={t('schedules.when.customTip')}>
          {whenPhrase(kept)}
          <button type="button" className="chg" onClick={() => onFields({ ...fields, choice: null })}>
            {t('schedules.when.change')}
          </button>
        </div>
      ) : (
        <span className="sf">
          <HowOftenMenu choice={fields.choice} inSession={inSession} onPick={(choice) => onFields({ ...fields, choice })} />
          <ChoiceField fields={fields} onFields={onFields} inSession={inSession} now={now} />
        </span>
      )}
      {echo && (
        <span className={echo.warn ? 'echo warn' : 'echo'} data-tip={inSession ? t('schedules.when.endsTip') : undefined}>
          <Facts text={echo.text} />
        </span>
      )}
    </>
  )
}
