// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, useState } from 'react'
import type { BrowserSavedSite, ClaudeLogin, Project } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { trace } from '../lib/trace'
import { chromeAbsentWhy } from '../mcp/mcp-list-copy'
import { ResetLink, SetEmpty, SettingRow, SideLbl } from './controls'
import { Button, Switch } from '../controls'
import { fmtSavedAt } from './ProjectPermissionsPanel'
import { FactDot } from '../lib/FactDot'
import { richT } from '../../i18n/rich'

const api = window.api
const log = trace('settings')

function ChromeRow({ project }: { project: Project }) {
  const setChrome = useStore((s) => s.setBrowserChrome)
  const [auth, setAuth] = useState<ClaudeLogin>()
  const on = project.browserChrome !== false
  const without = auth && auth !== 'unread' ? auth : undefined
  const t = useT()

  useEffect(() => {
    api.getClaudeAuth().then(setAuth, () => setAuth('unread'))
  }, [])

  return (
    <SettingRow
      label={t('settings.browser.chrome.label')}
      teach={without ? chromeAbsentWhy(without) : t('settings.browser.chrome.teach')}
      consq={t(without ? 'settings.browser.chrome.needsSignIn' : auth === 'unread' ? 'settings.browser.chrome.unread' : 'settings.browser.chrome.consq')}
    >
      <Switch
        on={on}
        disabled={!on && auth !== null}
        ariaLabel={t('settings.browser.chrome.label')}
        onChange={(on) => {
          log('write', { scope: 'project', key: 'browserChrome', value: on })
          setChrome(project.id, on)
        }}
      />
    </SettingRow>
  )
}

const KEEP_TEACH = api.platform === 'win32' ? 'settings.browser.keep.teachWin' : 'settings.browser.keep.teach'

export function BrowserSettingsPanel({ project }: { project: Project }) {
  const setKeepCookies = useStore((s) => s.setBrowserKeepCookies)
  const clearData = useStore((s) => s.clearBrowserData)
  const [sites, setSites] = useState<BrowserSavedSite[]>([])
  const [armed, setArmed] = useState(false)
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

  return (
    <>
      <ChromeRow project={project} />

      <SettingRow label={t('settings.browser.keep.label')} teach={t(KEEP_TEACH)} consq={t('settings.browser.keep.consq')}>
        <Switch
          on={project.browserKeepCookies !== false}
          ariaLabel={t('settings.browser.keep.label')}
          onChange={(on) => {
            log('write', { scope: 'project', key: 'browserKeepCookies', value: on })
            setKeepCookies(project.id, on)
          }}
        />
      </SettingRow>

      <SideLbl title={t('settings.browser.sites.teach')}>{t('settings.browser.sites.label')}</SideLbl>

      {sites.length === 0 && <SetEmpty />}
      {sites.map((s) => (
        <div className="set-row cfg-row" key={s.host}>
          <div className="info">
            <b>{s.host}</b>
            <span>
              {s.savedFrom ? (
                <>
                  {richT(t, 'settings.browser.sites.savedIn', { session: <i>{s.savedFrom}</i> })}
                  <FactDot />
                  {fmtSavedAt(s.savedAt)}
                </>
              ) : (
                <>
                  {t('settings.browser.sites.saved')}
                  <FactDot />
                  {fmtSavedAt(s.savedAt)}
                </>
              )}
            </span>
          </div>
          <div className="ctl">
            <ResetLink label={t('settings.permissions.rules.remove')} onClick={() => forget(s.host)} />
          </div>
        </div>
      ))}

      <div className="set-row danger-row">
        <div className="info">
          <b>{t('settings.browser.clear.label')}</b>
          <span>{t('settings.browser.clear.consq')}</span>
        </div>
        <div className="ctl">
          <Button
            variant="danger"
            data-tip={t('settings.browser.clear.tip')}
            onClick={() => {
              if (!armed) {
                setArmed(true)
                return
              }
              log('clearBrowserData', { projectId: project.id })
              setArmed(false)
              clearData(project.id)
            }}
          >
            {armed ? t('settings.browser.clear.confirm') : t('settings.browser.clear.button')}
          </Button>
        </div>
      </div>
    </>
  )
}
