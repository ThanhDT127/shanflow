// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, useState } from 'react'
import type { BrowserSavedSite, Project } from '@shared/protocol'
import { getT, useT } from '../../../i18n'
import { trace } from '../../lib/trace'
import { ExtItem } from '../ext/ExtItem'
import { ExtGroup } from '../ext/ExtParts'

const api = window.api
const log = trace('settings')

const fmtSavedAt = (ms?: number): string => (ms ? getT().date(ms, { month: 'short', day: 'numeric' }) : '')

export function SitesGroup({ project }: { project: Project }) {
  const [sites, setSites] = useState<BrowserSavedSite[]>([])
  const shownProject = useRef(project.id)
  const t = useT()

  useEffect(() => {
    shownProject.current = project.id
    let cancelled = false
    api.browserSavedSites(project.id).then((r) => {
      if (!cancelled) setSites(r)
    })
    return () => {
      cancelled = true
    }
  }, [project.id])

  const forget = (host: string): void => {
    log('browserForgetSite', { projectId: project.id, host })
    const pid = project.id
    api.browserForgetSite(pid, host).then((r) => {
      if (shownProject.current === pid) setSites(r)
    })
  }

  if (sites.length === 0) return null
  return (
    <ExtGroup heading={<b>{t('settings.perm.sites.label')}</b>} count={sites.length}>
      {sites.map((s) => {
        const how = s.savedFrom ? t('settings.perm.sites.allowedIn', { session: s.savedFrom }) : t('settings.perm.sites.allowed')
        const when = fmtSavedAt(s.savedAt)
        return (
          <ExtItem
            key={s.host}
            name={s.host}
            detail={when ? `${how} · ${when}` : how}
            menu={[{ label: t('common.remove'), run: () => forget(s.host), danger: true }]}
          />
        )
      })}
    </ExtGroup>
  )
}
