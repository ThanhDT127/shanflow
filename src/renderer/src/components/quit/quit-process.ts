// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { QuitProcess, SignInShell } from '@shared/protocol'
import { getT } from '../../i18n'

export interface ProcessRowText {
  name: string
  mono: boolean
  where: string
  tip: string
  show?: string
}

const SIGN_IN: Record<SignInShell, { command: string; engine: string }> = {
  claude: { command: 'claude auth login', engine: 'Claude' },
  antigravity: { command: 'agy acp --login', engine: 'Antigravity' }
}


export function processRowText(p: QuitProcess, owner: { session?: string; project?: string }): ProcessRowText {
  const t = getT()
  const project = owner.project || 'none'
  switch (p.kind) {
    case 'terminal':
      return {
        name: p.command ?? p.name,
        mono: p.command !== undefined,
        where: p.command === undefined ? '' : p.name,
        tip: t('chrome.quit.terminalTip', { name: p.name, session: owner.session || t('chrome.untitledSession'), project }),
        show: p.name
      }
    case 'run': {
      const step = p.step ? t('chrome.quit.step', { at: p.step.at, of: p.step.of }) : ''
      return {
        name: p.name,
        mono: false,
        where: step,
        tip: t('chrome.quit.runTip', { name: p.name, step: step || 'none', project, stops: p.stops ? 'yes' : 'no' }),
        show: p.name
      }
    }
    case 'sign-in':
      return { name: SIGN_IN[p.engine].command, mono: true, where: t('chrome.quit.signIn'), tip: t('chrome.quit.signInTip', { engine: SIGN_IN[p.engine].engine }) }
  }
}

export const processKey = (p: QuitProcess): string =>
  p.kind === 'terminal' ? p.terminalId : p.kind === 'run' ? p.runId : `sign-in:${p.engine}`
