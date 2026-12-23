// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useRef, useState } from 'react'
import { useStore } from '../../store'
import { prHost } from '../review/reviewLogic'
import type { MenuPos } from '../sidebar/RailMenu'
import { useT } from '../../i18n'
import { RequestGlyph } from './glyphs'
import { PinnedProjectRequests } from './ProjectRequests'

export function useProjectRequests(projectId: string) {
  const any = useStore((s) => s.requestProjects.has(projectId))
  const home = useStore((s) => s.requestsHomes[projectId])
  const loadHome = useStore((s) => s.loadRequestsHome)
  const [at, setAt] = useState<MenuPos | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const t = useT()
  const name = t('chrome.requests.head', prHost(home?.host === 'gitlab'))
  return {
    openAt: setAt,
    readHome: () => {
      if (home === undefined) void loadHome(projectId)
    },
    button: any && (
      <button
        ref={button}
        className="proj-action-btn proj-rq"
        tabIndex={-1}
        data-tip={name}
        aria-label={name}
        aria-haspopup="dialog"
        aria-expanded={!!at}
        onClick={(e) => {
          e.stopPropagation()
          const r = e.currentTarget.getBoundingClientRect()
          setAt(at ? null : { x: r.left, y: r.bottom })
        }}
      >
        <RequestGlyph />
      </button>
    ),
    popover: at && <PinnedProjectRequests projectId={projectId} pos={at} opener={button} onClose={() => setAt(null)} />
  }
}
