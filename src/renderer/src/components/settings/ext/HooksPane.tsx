// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, useState } from 'react'
import type { ConfigEntry, ConfigHook, ConfigScope, HooksAndCommands, Project, ScaffoldKind } from '@shared/protocol'
import { useT } from '../../../i18n'
import { Button } from '../../controls'
import { Lock } from '../../icons'
import { RailMenu, type MenuPos } from '../../sidebar/RailMenu'
import { ConfirmSheet } from '../../sidebar/FamilySheets'
import { trace } from '../../lib/trace'
import { ExtFrame, tabCount, useExtEngine, type ExtPaneProps } from './ExtFrame'
import { ExtItem, type ExtMenuEntry } from './ExtItem'
import { ExtEmpty, ExtGroup, ExtToolbar } from './ExtParts'
import { KINDS, filtered, shortPath, total, whereOf, type HookKind } from './hooks-model'

const api = window.api
const log = trace('settings')

type Engine = 'claude' | 'codex'
type Row = ConfigHook | ConfigEntry

interface HooksRead {
  data: HooksAndCommands | undefined
  failed: boolean
  read: () => void
}

function useHooksRead(projectId: string | undefined, engine: Engine, scope: ConfigScope, on: boolean): HooksRead {
  const at = `${projectId}:${scope}`
  const [read, setRead] = useState<{ at: string; data?: HooksAndCommands; failed?: true }>()
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!on || !projectId) return
    let gone = false
    api.hooksAndCommands(projectId, engine, scope).then(
      (data) => {
        if (!gone) setRead({ at, data })
      },
      () => {
        if (!gone) setRead({ at, failed: true })
      }
    )
    return () => {
      gone = true
    }
  }, [on, projectId, engine, scope, at, n])
  const mine = read?.at === at ? read : undefined
  return { data: mine?.data, failed: !!mine?.failed, read: () => setN((x) => x + 1) }
}

const CLAUDE_FOLDERS: Record<ConfigScope, Record<HookKind, string>> = {
  app: { hooks: '~/.claude/settings.json', commands: '~/.claude/commands', agents: '~/.claude/agents' },
  project: {
    hooks: '.claude/settings.json · .claude/settings.local.json · ~/.claude/settings.json',
    commands: '.claude/commands · ~/.claude/commands',
    agents: '.claude/agents · ~/.claude/agents'
  }
}

function Where({ row, scope, project }: { row: Row; scope: ConfigScope; project: Project }) {
  const t = useT()
  const w = whereOf(row, scope)
  if (!w) return null
  const file = shortPath(row.file, project.path, api.homeDir)
  if (w.kind === 'managed')
    return (
      <span className="sx-managed" data-tip={t('settings.hooks.tip.managed')}>
        <Lock />
        {t('settings.hooks.where.managed')}
      </span>
    )
  if (w.kind === 'plugin') return <span data-tip={t('settings.hooks.tip.plugin', { plugin: w.plugin ?? '' })}>{w.plugin}</span>
  if (w.kind === 'untrusted') return <span data-tip={t('settings.hooks.tip.untrusted', { plugin: w.plugin ?? '' })}>{t('settings.hooks.where.untrusted')}</span>
  return <span data-tip={t(`settings.hooks.tip.${w.kind}`, { file })}>{t(`settings.hooks.where.${w.kind}`)}</span>
}

const fileName = (file: string): string => file.split(/[\\/]/).pop() ?? file

function HookRows({
  kind,
  rows,
  count,
  engine,
  scope,
  project,
  onRemove
}: {
  kind: HookKind
  rows: Row[]
  count: number
  engine: Engine
  scope: ConfigScope
  project: Project
  onRemove: (row: ConfigEntry) => void
}) {
  const t = useT()
  const tip = engine === 'claude' ? CLAUDE_FOLDERS[scope][kind] : t(kind === 'hooks' ? 'settings.hooks.codexHooksTip' : 'settings.hooks.codexAgentsTip')
  const menu = (row: Row): ExtMenuEntry[] | undefined => {
    if (row.origin === 'plugin' || row.origin === 'managed' || !row.file || (engine === 'codex' && kind === 'hooks')) return undefined
    const open: ExtMenuEntry = { label: t('settings.hooks.open', { file: fileName(row.file) }), run: () => void api.openConfigFile(project.id, row.file) }
    if (engine === 'codex' || 'event' in row) return [open]
    return [open, '-', { label: t('settings.ext.menu.remove'), run: () => onRemove(row), danger: true }]
  }
  return (
    <ExtGroup heading={<b data-tip={tip}>{t(`settings.hooks.kind.${kind}`)}</b>} count={count}>
      {rows.map((row, i) =>
        'event' in row ? (
          <ExtItem
            key={`${row.file}:${row.event}:${row.matcher}:${i}`}
            name={row.event}
            inline={row.matcher}
            detail={row.command && <code>{row.command}</code>}
            find={row.command}
            state={<Where row={row} scope={scope} project={project} />}
            menu={menu(row)}
          />
        ) : (
          <ExtItem key={`${row.file}:${row.name}`} name={row.name} inline={row.description} state={<Where row={row} scope={scope} project={project} />} menu={menu(row)} />
        )
      )}
    </ExtGroup>
  )
}

function NewMenu({ onPick }: { onPick: (kind: ScaffoldKind) => void }) {
  const t = useT()
  const [pos, setPos] = useState<MenuPos | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const pick = (kind: ScaffoldKind): void => {
    setPos(null)
    onPick(kind)
  }
  return (
    <>
      <Button
        ref={trigger}
        small
        tip={t('settings.hooks.newTip')}
        aria-haspopup="menu"
        aria-expanded={!!pos}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setPos(pos ? null : { x: r.right, y: r.bottom, fromKeyboard: e.detail === 0 })
        }}
      >
        {t('settings.hooks.new')}
      </Button>
      {pos && (
        <RailMenu pos={pos} onClose={() => setPos(null)} beside alsoInside={[trigger]}>
          <button type="button" onClick={() => pick('command')}>
            {t('settings.hooks.newCommand')}
          </button>
          <button type="button" onClick={() => pick('agent')}>
            {t('settings.hooks.newAgent')}
          </button>
          <button type="button" onClick={() => pick('hook')}>
            {t('settings.hooks.newHook')}
          </button>
        </RailMenu>
      )}
    </>
  )
}

function EngineBody({ engine, scope, project, hooks }: { engine: Engine; scope: ConfigScope; project: Project; hooks: HooksRead }) {
  const t = useT()
  const [filter, setFilter] = useState('')
  const [removing, setRemoving] = useState<ConfigEntry | null>(null)
  const scaffold = (kind: ScaffoldKind): void => {
    log('scaffoldConfigEntry', { projectId: project.id, kind, scope })
    api.scaffoldConfigEntry(project.id, kind, scope).then(
      (path) => {
        void api.openConfigFile(project.id, path)
        hooks.read()
      },
      (e: unknown) => log('scaffoldConfigEntry failed', { error: String(e) })
    )
  }
  const remove = (row: ConfigEntry): void => {
    log('removeConfigEntry', { projectId: project.id, name: row.name })
    api.removeConfigEntry(project.id, row.file).then(hooks.read, (e: unknown) => log('removeConfigEntry failed', { error: String(e) }))
  }
  const { data } = hooks
  const shown = data && filtered(data, filter)
  const q = filter.trim()
  return (
    <>
      <ExtToolbar filter={filter} onFilter={setFilter} placeholder={t('settings.hooks.filter')}>
        {engine === 'claude' && <NewMenu onPick={scaffold} />}
      </ExtToolbar>
      {!data || !shown ? (
        <ExtEmpty title={hooks.failed ? t('settings.hooks.readFailed') : t('settings.hooks.reading')} />
      ) : (
        <>
          {KINDS.map((kind) =>
            shown[kind].length > 0 ? (
              <HookRows key={kind} kind={kind} rows={shown[kind]} count={data[kind].length} engine={engine} scope={scope} project={project} onRemove={setRemoving} />
            ) : null
          )}
          {total(shown) === 0 && <ExtEmpty title={q ? t('settings.hooks.noMatch', { q }) : t(`settings.hooks.none.${engine}`)} />}
        </>
      )}
      {removing && (
        <ConfirmSheet
          label={t('settings.hooks.remove.head', { name: removing.name })}
          head={t('settings.hooks.remove.head', { name: removing.name })}
          body={t('settings.hooks.remove.body', { file: shortPath(removing.file, project.path, api.homeDir) })}
          danger={{ label: t('common.remove'), run: () => (setRemoving(null), remove(removing)) }}
          onClose={() => setRemoving(null)}
        />
      )}
    </>
  )
}

export function HooksPane({ scope, project, active }: ExtPaneProps) {
  const t = useT()
  const current = useExtEngine()
  const claude = useHooksRead(project?.id, 'claude', scope, active && current === 'claude')
  const codex = useHooksRead(project?.id, 'codex', scope, active && current === 'codex')
  const count = (r: HooksRead, engine: Engine) => (!project || r.failed ? null : tabCount(r.data ? total(r.data) : undefined, engine, current))
  return (
    <ExtFrame
      tabs={[
        { engine: 'claude', count: count(claude, 'claude') },
        { engine: 'codex', count: count(codex, 'codex') },
        { engine: 'antigravity', count: 'none', why: t('settings.hooks.agy'), whyMore: t('settings.hooks.agyMore') }
      ]}
    >
      {(engine) =>
        !project ? (
          <ExtEmpty title={t('settings.hooks.noProject')} />
        ) : (
          <EngineBody key={engine} engine={engine as Engine} scope={scope} project={project} hooks={engine === 'codex' ? codex : claude} />
        )
      }
    </ExtFrame>
  )
}
