// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import { fold } from '@shared/fold'
import type { PhoneSharing, PhoneStatus } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { Checkbox, Field, Segmented } from '../controls'
import { Folder, Search } from '../icons'
import { InfoTip } from '../lib/InfoTip'
import { trace } from '../lib/trace'

const api = window.api
const log = trace('settings')
const SEARCH_FROM = 9

export function PhoneProjects({ status }: { status: PhoneStatus }) {
  const t = useT()
  const projects = useStore((s) => s.projects)
  const sessions = useStore((s) => s.sessions)
  const [q, setQ] = useState('')
  const [closed, setClosed] = useState<Record<string, string>>({})
  const { mode, projects: ticked } = status.sharing
  const only = mode === 'only'
  const openOn = (projectId: string): string | undefined =>
    status.devices.find((d) => d.connected && d.open.some((sid) => sessions.find((s) => s.id === sid)?.projectId === projectId))?.name
  const share = (next: PhoneSharing, hidden: string[]): void => {
    log('write', { key: 'phoneSharing', mode: next.mode, n: next.projects.length })
    const closing = Object.fromEntries(hidden.flatMap((id) => (openOn(id) ? [[id, openOn(id)!]] : [])))
    setClosed((c) => ({ ...Object.fromEntries(Object.entries(c).filter(([id]) => !next.projects.includes(id))), ...closing }))
    void api.phoneSetSharing(next)
  }
  const tick = (id: string, on: boolean): void =>
    share({ mode: 'only', projects: on ? [...ticked, id] : ticked.filter((p) => p !== id) }, on ? [] : [id])
  const word = fold(q.trim())
  const shown = projects.filter((p) => fold(p.name).includes(word))
  return (
    <div className="sx-g" data-find="">
      <div className="phone-devices-h phone-proj-h">
        <b>
          {t('settings.phone.projects')}
          <InfoTip title={t('settings.phone.projects')} text={t('settings.phone.projectsAbout')} />
        </b>
        {only && projects.length > 0 && (
          <span className="phone-devices-n">{t('settings.phone.projectsOf', { n: ticked.filter((id) => projects.some((p) => p.id === id)).length, m: projects.length })}</span>
        )}
        <Segmented
          className="phone-proj-mode"
          ariaLabel={t('settings.phone.projects')}
          value={mode}
          options={[
            { value: 'all', label: t('settings.phone.projectsAll') },
            { value: 'only', label: t('settings.phone.projectsOnly') }
          ]}
          onChange={(m) => m !== mode && share({ mode: m, projects: [] }, m === 'only' ? projects.map((p) => p.id) : [])}
        />
      </div>
      {only && (
        <div className="sx-box prm-box phone-proj-box">
          {ticked.length === 0 && projects.length > 0 && <p className="phone-proj-warn">{t('settings.phone.projectsNone')}</p>}
          {projects.length >= SEARCH_FROM && (
            <label className="phone-proj-find">
              <Search className="phone-proj-find-i" />
              <Field
                type="search"
                value={q}
                aria-label={t('settings.phone.projectsFind')}
                placeholder={t('settings.phone.projectsFind')}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Escape' || !q) return
                  e.preventDefault()
                  setQ('')
                }}
              />
            </label>
          )}
          <div className="phone-proj-list">
            {shown.length === 0 && <div className="phone-empty">{t(projects.length ? 'settings.phone.projectsNoMatch' : 'settings.phone.projectsEmpty')}</div>}
            {shown.map((p) => (
              <Checkbox key={p.id} className="phone-proj" checked={ticked.includes(p.id)} onChange={(on) => tick(p.id, on)}>
                <Folder className="phone-proj-i" />
                <span className="phone-proj-n">{p.name}</span>
                <span className="phone-proj-p">{p.path}</span>
                {p.id in closed && <span className="phone-proj-q">{t('settings.phone.closedOn', { name: closed[p.id]! })}</span>}
              </Checkbox>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
