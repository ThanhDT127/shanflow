// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { execFile, type ExecFileOptions } from 'child_process'
import { stat } from 'fs/promises'
import { pathToFileURL } from 'node:url'
import { shell } from 'electron'
import { underAllowedRoot } from '../../allowed-root'
import { logger } from '../../platform/logger'
import { KeepAwake } from '../../platform/keep-awake'
import { runsWhenOpened } from '../../platform/runs-when-opened'
import type { HandlerContext, HandlersFor } from '../handler-context'

const rlog = logger('renderer')

export async function openUnlessRunnable(path: string, open: () => Promise<unknown>): Promise<void> {
  if (await runsWhenOpened(path)) shell.showItemInFolder(path)
  else await open()
}

interface TerminalExecSpec {
  cmd: string
  args: string[]
  options?: ExecFileOptions
}

export function terminalExecSpec(platform: NodeJS.Platform, path: string): TerminalExecSpec {
  if (platform === 'darwin') return { cmd: 'open', args: ['-a', 'Terminal', path] }
  if (platform === 'win32') {
    return { cmd: 'cmd', args: ['/c', 'start', '', 'cmd', '/K'], options: { cwd: path } }
  }
  return { cmd: 'x-terminal-emulator', args: [`--working-directory=${path}`] }
}

function launchRoots(ctx: HandlerContext): string[] {
  return ctx.projectStore.listProjects().flatMap((p) => [p.path, ...ctx.manager.worktrees.listForProject(p.id).map((w) => w.path)])
}

export function osHandlers(
  ctx: HandlerContext
): HandlersFor<'openInEditor' | 'showInFinder' | 'showInTerminal' | 'openInBrowser' | 'getAccount' | 'setKeepAwake' | 'setShownSession'> {
  const keepAwake = new KeepAwake()
  return {
    openInEditor: async (path: string) => {
      if (!underAllowedRoot(path, launchRoots(ctx))) return
      await openUnlessRunnable(path, () => shell.openPath(path))
    },
    showInFinder: async (path: string) => {
      if (!underAllowedRoot(path, launchRoots(ctx))) return
      const st = await stat(path).catch(() => null)
      if (st?.isFile()) shell.showItemInFolder(path)
      else await openUnlessRunnable(path, () => shell.openPath(path))
    },
    showInTerminal: async (path: string) => {
      if (!underAllowedRoot(path, launchRoots(ctx))) return
      const { cmd, args, options } = terminalExecSpec(process.platform, path)
      await new Promise<void>((res) => {
        execFile(cmd, args, options ?? {}, (err) => {
          if (err) rlog.warn(`showInTerminal failed (${cmd}): ${err.message}`)
          res()
        })
      })
    },
    openInBrowser: async (path: string) => {
      if (!underAllowedRoot(path, launchRoots(ctx))) return
      await openUnlessRunnable(path, () => shell.openExternal(pathToFileURL(path).href))
    },
    getAccount: () => ctx.detectAccount(),
    setKeepAwake: async (on: boolean) => keepAwake.set(on),
    setShownSession: (sessionId: string | null) => ctx.shownSession.set(sessionId)
  }
}
