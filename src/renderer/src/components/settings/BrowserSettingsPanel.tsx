// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useState } from 'react'
import type { Project } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { trace } from '../lib/trace'
import { CascadeSelect, SettingRow, SideLbl } from './controls'
import { Button, Switch } from '../controls'
import { ChromeExtensionRow } from './ChromeExtensionRow'
import { ProjectBrowsers } from './ProjectBrowsers'

const api = window.api
const log = trace('settings')

const WIN = api.platform === 'win32'

const pick = (on: boolean | undefined): string => (on === undefined ? '' : on ? 'on' : 'off')
const choice = (v: string): boolean | null => (v === '' ? null : v === 'on')

export function AppBrowserPanel() {
  const keep = useStore((s) => s.browserKeepCookies)
  const chrome = useStore((s) => s.browserChrome)
  const setKeep = useStore((s) => s.setAppBrowserKeepCookies)
  const setChrome = useStore((s) => s.setAppBrowserChrome)
  const t = useT()

  return (
    <>
      <SettingRow label={t('settings.browser.keep.label')} teach={t(WIN ? 'settings.browser.keep.teachAppWin' : 'settings.browser.keep.teachApp')}>
        <Switch
          on={keep}
          ariaLabel={t('settings.browser.keep.label')}
          onChange={(on) => {
            log('write', { scope: 'app', key: 'browserKeepCookies', value: on })
            setKeep(on)
          }}
        />
      </SettingRow>
      <SideLbl>{t('settings.browser.yours.label')}</SideLbl>
      <SettingRow
        label={t('settings.browser.chrome.label')}
        teach={`${t('settings.browser.chrome.teach')} ${t('settings.browser.chrome.privacy')}`}
        consq={t('settings.browser.chrome.consq')}
      >
        <Switch
          on={chrome}
          ariaLabel={t('settings.browser.chrome.label')}
          onChange={(on) => {
            log('write', { scope: 'app', key: 'browserChrome', value: on })
            setChrome(on)
          }}
        />
      </SettingRow>
      <ChromeExtensionRow />
    </>
  )
}

export function BrowserSettingsPanel({ project }: { project: Project }) {
  const appKeep = useStore((s) => s.browserKeepCookies)
  const appChrome = useStore((s) => s.browserChrome)
  const setKeep = useStore((s) => s.setBrowserKeepCookies)
  const setChrome = useStore((s) => s.setBrowserChrome)
  const clearData = useStore((s) => s.clearBrowserData)
  const [armed, setArmed] = useState(false)
  const t = useT()
  const onOff = [
    { value: 'on', label: t('settings.on') },
    { value: 'off', label: t('settings.off') }
  ]
  const app = (on: boolean): string => t('settings.inheritApp', { value: t(on ? 'settings.on' : 'settings.off') })

  return (
    <>
      <SettingRow label={t('settings.browser.keep.label')} teach={t(WIN ? 'settings.browser.keep.teachWin' : 'settings.browser.keep.teach')}>
        <CascadeSelect
          ariaLabel={t('settings.browser.keep.label')}
          value={pick(project.browserKeepCookies)}
          inheritLabel={app(appKeep)}
          options={onOff}
          onChange={(v) => {
            log('write', { scope: 'project', key: 'browserKeepCookies', value: v })
            setKeep(project.id, choice(v))
          }}
        />
      </SettingRow>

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

      <SideLbl>{t('settings.browser.yours.label')}</SideLbl>
      <SettingRow
        label={t('settings.browser.chrome.label')}
        teach={`${t('settings.browser.chrome.teach')} ${t('settings.browser.chrome.privacy')}`}
        consq={t('settings.browser.chrome.consq')}
      >
        <CascadeSelect
          ariaLabel={t('settings.browser.chrome.label')}
          value={pick(project.browserChrome)}
          inheritLabel={app(appChrome)}
          options={onOff}
          onChange={(v) => {
            log('write', { scope: 'project', key: 'browserChrome', value: v })
            setChrome(project.id, choice(v))
          }}
        />
      </SettingRow>
      <ProjectBrowsers project={project} />
    </>
  )
}
