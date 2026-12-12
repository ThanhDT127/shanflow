// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { UsageModelRollup, UsageType, UsageTypeRollup } from '@shared/protocol'
import { DimTable, type DimRow } from './DimTable'
import type { MessageKey } from '@shared/i18n'
import { useT } from '../../i18n'
import { RowMark } from './EngineSeg'

type Dim = 'model' | 'type'

const TYPE_LABEL: Record<UsageType, MessageKey> = {
  main: 'schedules.insights.type.main',
  nested: 'schedules.insights.type.nested',
  scheduled: 'schedules.insights.type.scheduled'
}

function modelRows(byModel: UsageModelRollup[], marks: boolean): DimRow[] {
  return byModel.map((m) => ({
    ...m,
    key: `${m.engine}:${m.model}`,
    name: marks ? (
      <span className="mdl">
        <RowMark engine={m.engine} />
        {m.model}
      </span>
    ) : (
      m.model
    )
  }))
}

function typeRows(byType: UsageTypeRollup[], t: ReturnType<typeof useT>): DimRow[] {
  return byType.filter((r) => r.tokens > 0).map((r) => ({ ...r, key: r.type, name: t(TYPE_LABEL[r.type]) }))
}

function DimSeg({ dim, onPick }: { dim: Dim; onPick: (d: Dim) => void }): React.JSX.Element {
  const t = useT()
  return (
    <div className="seg" role="group" aria-label={t('schedules.insights.groupBy')}>
      {(['model', 'type'] as const).map((d) => (
        <button key={d} className={d === dim ? 'on' : ''} aria-pressed={d === dim} onClick={() => onPick(d)}>
          {t(d === 'model' ? 'schedules.form.model' : 'schedules.insights.type.head')}
        </button>
      ))}
    </div>
  )
}

export function ConcentrateCard({
  byModel,
  byType,
  warm,
  marks
}: {
  byModel: UsageModelRollup[]
  byType: UsageTypeRollup[]
  warm: boolean
  marks: boolean
}): React.JSX.Element {
  const t = useT()
  const [dim, setDim] = useState<Dim>('model')
  return (
    <div className="card">
      <div className="card-top">
        <span className="lbl">{t('schedules.insights.concentrate')}</span>
        <DimSeg dim={dim} onPick={setDim} />
      </div>
      {dim === 'model' ? (
        <DimTable head={t('schedules.form.model')} rows={modelRows(byModel, marks)} warm={warm} />
      ) : (
        <DimTable head={t('schedules.insights.type.head')} rows={typeRows(byType, t)} warm={warm} />
      )}
    </div>
  )
}
