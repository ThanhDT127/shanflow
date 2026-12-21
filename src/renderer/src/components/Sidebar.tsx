// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useMemo } from 'react'
import { useStore, projectsForWorkspace } from '../store'
import { Plus, Search, BarChart, FolderPlus } from './icons'
import { AccountFoot } from './sidebar/AccountFoot'
import { SelectionLayer } from './sidebar/SelectionBar'
import { EngineUsageBox } from './sidebar/EngineUsageBox'
import { ProjectRow } from './sidebar/ProjectRow'
import { focusedProject } from '../store/slices/project-focus'
import { ScheduledNavRow } from './sidebar/ScheduledNavRow'
import { ListLabel, useSideFind } from './sidebar/SideFind'
import { startResize } from './sidebar/resize'
import { useAltPeek } from './sidebar/useAltPeek'
import { useSessionTree } from './sidebar/tree-nav'
import { trace } from './lib/trace'
import { chordAria, chordLabel } from './lib/chords'
import { useT } from '../i18n'
import { TEST_IDS } from '../testids'

const log = trace('sidebar')

export function Sidebar() {
  const allProjects = useStore((s) => s.projects)
  const allSessions = useStore((s) => s.sessions)
  const activeWorkspaceId = useStore((s) => s.activeWorkspaceId)
  const selectedProjectId = useStore((s) => s.selectedProjectId)
  const view = useStore((s) => s.view)
  const addProject = useStore((s) => s.addProject)
  const selectProject = useStore((s) => s.selectProject)
  const openNew = useStore((s) => s.openNew)
  const openSearch = useStore((s) => s.openSearch)
  const openDashboard = useStore((s) => s.openDashboard)
  const sessionSort = useStore((s) => s.sessionSort)
  const engAlways = useStore((s) => s.sessionEngineIcons === 'always')
  const focus = useStore(focusedProject)
  const tree = useSessionTree()
  const find = useSideFind(tree.focus)
  useAltPeek()

  const projects = useMemo(
    () => projectsForWorkspace(allProjects, activeWorkspaceId).filter((p) => !focus || p.id === focus),
    [allProjects, activeWorkspaceId, focus]
  )

  const q = find.q
  const visibleProjects = q
    ? projects.filter((p) => allSessions.some((s) => s.projectId === p.id && s.title.toLowerCase().includes(q)))
    : projects
  function newSession() {
    const pid = projects.some((p) => p.id === selectedProjectId)
      ? selectedProjectId!
      : projects[0]?.id
    if (!pid) {
      log('new-session', { action: 'addProject' })
      addProject()
      return
    }
    log('new-session', { projectId: pid })
    selectProject(pid)
    openNew()
  }

  const t = useT()
  return (
    <aside className={`sidebar${engAlways ? ' eng-always' : ''}`} data-region="sidebar" data-testid={TEST_IDS.sidebar} tabIndex={-1} onKeyDown={find.onKeyDown}>
      {}
      <div className="side-scroll">
        <nav className="nav">
          <button
            className="no-drag"
            data-testid={TEST_IDS.sidebarNewSession}
            onClick={newSession}
            disabled={projects.length === 0}
            aria-keyshortcuts={chordAria('newSession')}
          >
            <Plus />
            {t('chrome.palette.newSession')}
            <span className="nav-key">{chordLabel('newSession')}</span>
          </button>
          <a
            className={view === 'history' ? 'active' : ''}
            data-testid={TEST_IDS.sidebarSearch}
            onClick={openSearch}
            data-tip={t('chrome.palette.searchAll')}
            aria-keyshortcuts={chordAria('searchAll')}
          >
            <Search />
            {t('common.search')}
            <span className="nav-key">{chordLabel('searchAll')}</span>
          </a>
          <a
            className={view === 'dashboard' || view === 'usage' ? 'active' : ''}
            onClick={openDashboard}
            aria-keyshortcuts={chordAria('insights')}
          >
            <BarChart />
            {t('chrome.palette.insights')}
            <span className="nav-key">{chordLabel('insights')}</span>
          </a>
          <ScheduledNavRow />
        </nav>

        <ListLabel find={find} empty={projects.length === 0} />
        {projects.length === 0 && (
          <div className="projects">
            <button className="proj-h add-proj" data-tip={t('chrome.sidebar.addProjectTip')} onClick={addProject}>
              <FolderPlus className="pfolder" />
              <span className="pname">{t('chrome.palette.addProject')}</span>
            </button>
          </div>
        )}

        {}
        <div
          ref={tree.ref}
          hidden={projects.length === 0}
          className={`projects${sessionSort === 'none' ? ' manual' : ''}`}
          role="tree"
          aria-label={t('chrome.palette.scope.sessions')}
          onKeyDown={tree.onKeyDown}
          onFocus={tree.onFocus}
          onBlur={tree.onBlur}
        >
          {q && visibleProjects.length === 0 && <p className="side-none">{t('chrome.recent.noMatch')}</p>}
          {visibleProjects.map((p) => (
            <ProjectRow key={p.id} project={p} filter={q} />
          ))}
        </div>
      </div>

      <EngineUsageBox />
      <AccountFoot />
      <SelectionLayer />

      <div className="sidebar-resizer no-drag" onMouseDown={startResize} />
    </aside>
  )
}
