// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { Session } from '@shared/protocol'
import { useStore, groupsForProject } from '../../store'
import { PlusGlyph, TagGlyph, Tick, UngroupedGlyph } from './menu-glyphs'
import { moveSessions, moveToNewGroup } from './selection-actions'
import { useT } from '../../i18n'

export function GroupChoices({ sessions, onClose }: { sessions: readonly Session[]; onClose: () => void }) {
  const groups = useStore((s) => s.groups)
  const projectGroups = groupsForProject(groups, sessions[0]!.projectId)
  const t = useT()
  const allIn = (groupId: string | null): boolean => sessions.every((x) => (x.groupId ?? null) === groupId)
  const pick = (run: () => Promise<void>): void => {
    onClose()
    void run()
  }

  return (
    <>
      {projectGroups.map((g) => (
        <button
          key={g.id}
          role="menuitemradio"
          aria-checked={allIn(g.id)}
          className={allIn(g.id) ? 'cur' : undefined}
          onClick={() => pick(() => moveSessions(sessions, g.id))}
        >
          <TagGlyph />
          {g.name}
          <Tick on={allIn(g.id)} />
        </button>
      ))}
      {projectGroups.length > 0 && <div className="rail-div" />}
      <button
        role="menuitemradio"
        aria-checked={allIn(null)}
        className={allIn(null) ? 'cur' : undefined}
        onClick={() => pick(() => moveSessions(sessions, null))}
      >
        <UngroupedGlyph />
        {t('chrome.group.ungrouped')}
        <Tick on={allIn(null)} />
      </button>
      <div className="rail-div" />
      <button className="mk-new" onClick={() => pick(() => moveToNewGroup(sessions))}>
        <PlusGlyph />
        {t('chrome.group.newEllipsis')}
      </button>
    </>
  )
}
