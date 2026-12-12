// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { FileChange } from '@shared/protocol'
import type { MessageKey } from '@shared/i18n'
import { getT, useT } from '../../i18n'

export type GitMark = 'mod' | 'add' | 'new' | 'conf' | 'ign'

const TIP: Record<GitMark, MessageKey> = {
  mod: 'chrome.gitMark.modified',
  add: 'chrome.gitMark.added',
  new: 'chrome.gitMark.untracked',
  conf: 'chrome.gitMark.conflicted',
  ign: 'chrome.gitMark.ignored'
}
const WORD: Record<GitMark, MessageKey> = {
  mod: 'chrome.gitMark.modifiedWord',
  add: 'chrome.gitMark.addedWord',
  new: 'chrome.gitMark.untrackedWord',
  conf: 'chrome.gitMark.conflictedWord',
  ign: 'chrome.gitMark.ignoredWord'
}

export function gitMarkOf(f: Pick<FileChange, 'changeType' | 'conflicted'> | undefined): GitMark | null {
  if (!f) return null
  if (f.conflicted) return 'conf'
  if (f.changeType === 'D') return null
  return f.changeType === 'A' ? 'add' : f.changeType === 'N' ? 'new' : 'mod'
}

export const gitClass = (m: GitMark | null): string | undefined => (m ? `git-${m}` : undefined)
export const gitTip = (m: GitMark): string => getT()(TIP[m])
export const gitPathTip = (path: string, m: GitMark | null): string =>
  m ? `${path} — ${gitTip(m)}` : path

export function GitWord({ mark }: { mark: GitMark | null }): React.JSX.Element | null {
  const t = useT()
  return mark ? <span className="vh"> {t(WORD[mark])}</span> : null
}
