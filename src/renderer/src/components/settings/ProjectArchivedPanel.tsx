// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { Project, Session } from '@shared/protocol'
import { useT, type T } from '../../i18n'
import { useStore } from '../../store'
import { relAgo } from '../../store/format'
import { FilterField } from '../lib/FilterField'
import { trace } from '../lib/trace'
import { onFilterEscape } from '../lib/overlay/escape'
import { DeleteSessionSheet } from '../sidebar/FamilySheets'

const log = trace('settings')

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

function filedLine(t: T, archivedAt: number | undefined): string {
  if (archivedAt === undefined) return t('settings.archived.line')
  const when = Date.now() - archivedAt <= WEEK_MS ? relAgo(archivedAt) : t.date(archivedAt, { month: 'short', day: 'numeric' })
  return t('settings.archived.lineWhen', { when })
}

export function ProjectArchivedPanel({ project }: { project: Project }) {
  const archivedSessions = useStore((s) => s.archivedSessions)
  const restoreSession = useStore((s) => s.restoreSession)
  const [query, setQuery] = useState('')
  const [deleting, setDeleting] = useState<Session | null>(null)
  const t = useT()

  const filed = archivedSessions
    .filter((s) => s.projectId === project.id)
    .sort((a, b) => (b.archivedAt ?? b.lastActiveAt) - (a.archivedAt ?? a.lastActiveAt))
  const q = query.trim().toLowerCase()
  const shown = filed.filter((s) => !q || s.title.toLowerCase().includes(q))

  const restore = (s: Session): void => {
    log('archived-restore', { sid: s.id })
    void restoreSession(s.id)
  }

  return (
    <>
      <FilterField
        icon
        className="arch-search"
        onClear={() => setQuery('')}
        placeholder={t('settings.archived.filter')}
        aria-label={t('settings.archived.filter')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={onFilterEscape(query, () => setQuery(''))}
      />

      {shown.map((s) => (
        <div className="arch-item" key={s.id}>
          <div className="set-row arch-row">
            <div className="info">
              <b>{s.title}</b>
              <span>{filedLine(t, s.archivedAt)}</span>
            </div>
            <div className="ctl arch-acts">
              <button
                type="button"
                className="arch-act"
                data-tip={t('settings.archived.restoreTip')}
                onClick={() => restore(s)}
              >
                {t('settings.archived.restore')}
              </button>
              <button
                type="button"
                className="arch-act del"
                data-tip={t('settings.archived.deleteTip')}
                onClick={() => setDeleting(s)}
              >
                {t('common.delete')}
              </button>
            </div>
          </div>
        </div>
      ))}

      {deleting && <DeleteSessionSheet session={deleting} onClose={() => setDeleting(null)} />}

      {filed.length === 0 ? (
        <div className="arch-empty">
          <b>{t('settings.archived.empty')}</b>
          <span>{t('settings.archived.emptyHint')}</span>
        </div>
      ) : (
        shown.length === 0 && (
          <div className="arch-empty">
            <b>{t('settings.archived.noMatch', { q: query.trim() })}</b>
          </div>
        )
      )}
    </>
  )
}
