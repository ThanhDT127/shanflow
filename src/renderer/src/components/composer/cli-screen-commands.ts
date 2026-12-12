// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { ENGINE_IDS } from '@shared/engines'
import { useStore } from '../../store'
import { getT } from '../../i18n'
import { repeatsOf } from '../../store/schedule-selectors'
import type { MessageKey } from '@shared/i18n'
import type { AppCommand, AppCommandCtx } from './app-commands'
import { withText } from '../../i18n/lazy'

export type AppCommandRow = Omit<AppCommand, 'description'> & { description: MessageKey }

export const described = ({ description, ...c }: AppCommandRow): AppCommand => withText(c, { description })

const ALL = ENGINE_IDS
const CLAUDE = ['claude'] as const

const FULL_CHANGELOG = 'https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md'

async function showVersion({ s }: AppCommandCtx): Promise<void> {
  if (!s.account.claude?.version) await s.refreshAccount()
  const v = useStore.getState().account.claude?.version
  if (v) s.flashHint(`Claude Code ${v}`, 3000)
  else s.openSettings('claude')
}

function showLoops({ s, sessionId }: AppCommandCtx): void {
  if (repeatsOf(s.schedules, sessionId!).length) return useStore.setState({ schedulePopFor: sessionId })
  const session = s.sessions.find((x) => x.id === sessionId)!
  s.openScheduleForm({ target: { kind: 'session', sessionId: session.id }, projectId: session.projectId })
}

export function releaseNotesFrom(changelog: string, version: string | undefined, count = 10): string {
  const sections = changelog.split(/^## /m).slice(1)
  const from = Math.max(0, sections.findIndex((sec) => sec.split(/\s/, 1)[0] === version))
  return [...sections.slice(from, from + count).map((sec) => `## ${sec.trimEnd()}`), `[Full changelog](${FULL_CHANGELOG})`].join('\n\n')
}

async function showReleaseNotes({ s }: AppCommandCtx): Promise<void> {
  const fetching = getT()('composer.hint.fetchingNotes')
  s.flashHint(fetching, 8000)
  const changelog = await window.api.getClaudeReleaseNotes()
  if (!changelog) return s.flashHint(getT()('composer.hint.notesFailed'), 3000)
  useStore.setState((now) => (now.hint === fetching ? { hint: null } : {}))
  const v = useStore.getState().account.claude?.version
  useStore.getState().glanceInline('Claude Code release notes.md', { id: `release-notes-${v}`, text: releaseNotesFrom(changelog, v) })
}

function viewedProject(s: AppCommandCtx['s'], sessionId: string | null): string | null {
  return s.sessions.find((x) => x.id === sessionId)?.projectId ?? s.selectedProjectId
}

function sandbox({ s, sessionId }: AppCommandCtx, arg: string): void {
  const pattern = /^exclude\s+(.+)$/i.exec(arg)?.[1]!.trim().replace(/^["']|["']$/g, '')
  const projectId = viewedProject(s, sessionId)
  if (!pattern || !projectId) return s.openSettings('projpermissions')
  window.api.setSandboxSettings(projectId, { exclude: pattern }).then(
    () => s.flashHint(getT()('composer.hint.sandboxExcluded', { pattern }), 3000),
    () => s.flashHint(getT()('settings.sandbox.unsaved'), 4000)
  )
}

const ROWS: AppCommandRow[] = [
  { name: 'version', description: 'composer.cmd.version', engines: CLAUDE, newView: true, run: (ctx) => void showVersion(ctx) },
  { name: 'release-notes', description: 'composer.cmd.releaseNotes', engines: CLAUDE, newView: true, run: (ctx) => void showReleaseNotes(ctx) },
  { name: 'loops', description: 'composer.cmd.loops', engines: ALL, newView: false, run: showLoops },
  { name: 'skill-doctor', description: 'composer.cmd.skillDoctor', engines: CLAUDE, newView: false, run: ({ s }) => s.openSettings('skillsproj') },
  {
    name: 'sandbox',
    description: 'composer.cmd.sandbox',
    argumentHint: 'exclude "pattern"',
    engines: CLAUDE,
    newView: true,
    when: () => window.api.platform !== 'win32',
    run: sandbox
  }
]

export const CLI_SCREEN_COMMANDS: AppCommand[] = ROWS.map(described)
