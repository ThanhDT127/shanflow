// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Fragment, useEffect, useState } from 'react'
import type { Project, ProjectVcs } from '@shared/protocol'
import { useCopyFeedback } from '../../lib/clipboard'
import { useT } from '../../../i18n'
import { useStore } from '../../../store'
import { IconButton } from '../../controls'
import { Check, Copy, FolderOpen } from '../../icons'

const api = window.api

export function homeRelative(path: string, home: string): string {
  if (!home || !path.startsWith(home)) return path
  const rest = path.slice(home.length)
  return rest === '' ? '~' : /^[\\/]/.test(rest) ? `~${rest}` : path
}

const FORGES = new Set(['github.com', 'gitlab.com', 'bitbucket.org', 'codeberg.org'])

export function originWebUrl({ origin, originUrl }: Pick<ProjectVcs, 'origin' | 'originUrl'>): string | null {
  if (!origin || !originUrl) return null
  const scheme = /^(https?):\/\//i.exec(originUrl)?.[1]?.toLowerCase()
  if (scheme) return `${scheme}://${origin}`
  return FORGES.has(origin.split('/')[0]?.toLowerCase() ?? '') ? `https://${origin}` : null
}

const slashBreaks = (text: string) =>
  text.split('/').map((part, i) => (
    <Fragment key={i}>
      {i > 0 && '/'}
      {i > 0 && <wbr />}
      <span className="pgen-seg">{part}</span>
    </Fragment>
  ))

export function FolderBox({ project }: { project: Project }) {
  const [vcs, setVcs] = useState<ProjectVcs | null>(null)
  const { copied, copy } = useCopyFeedback(() => project.path)
  const remote = useCopyFeedback(() => vcs?.originUrl ?? '')
  const sessions = useStore((s) => s.sessions.filter((x) => x.projectId === project.id && !x.archived).length)
  const t = useT()

  useEffect(() => {
    let cancelled = false
    setVcs(null)
    api.getProjectVcs(project.id).then((v) => {
      if (!cancelled) setVcs(v)
    })
    return () => {
      cancelled = true
    }
  }, [project.id])

  const web = vcs ? originWebUrl(vcs) : null
  return (
    <div className="sx-g">
      <div className="sx-box">
        <div className="pgen-folder" data-find="">
          <div className="pgen-name">
            <b>{project.name}</b>
            <span className="pgen-count">{t('settings.pgen.sessions', { count: sessions })}</span>
          </div>
          <div className="pgen-line">
            <span className="pgen-path" data-tip={project.path}>
              <bdi>{homeRelative(project.path, api.homeDir)}</bdi>
            </span>
            <IconButton variant="ghost" small label={copied ? t('common.copied') : t('settings.project.copyPath')} onClick={copy}>
              {copied ? <Check /> : <Copy />}
            </IconButton>
            <IconButton
              variant="ghost"
              small
              label={api.platform === 'win32' ? t('chrome.folder.showInExplorer') : t('chrome.folder.showInFinder')}
              onClick={() => void api.showInFinder(project.path)}
            >
              <FolderOpen />
            </IconButton>
          </div>
          {vcs?.git && (
            <div className="pgen-line pgen-git">
              {vcs.origin && (
                <span className="pgen-origin">
                  {web ? (
                    <a href={web} target="_blank" rel="noreferrer">
                      {slashBreaks(vcs.origin)} ↗
                    </a>
                  ) : (
                    slashBreaks(vcs.origin)
                  )}
                </span>
              )}
              {vcs.branch && <span className="pgen-br" data-tip={vcs.branch}>⑂ {vcs.branch}</span>}
              {vcs.originUrl && (
                <IconButton variant="ghost" small label={remote.copied ? t('common.copied') : t('settings.pgen.copyRemote')} onClick={remote.copy}>
                  {remote.copied ? <Check /> : <Copy />}
                </IconButton>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
