// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PushFailure, PushFix } from '@shared/protocol'
import type { MessageKey } from '@shared/i18n'
import { getT, type T } from '../../../i18n'

export const FIX_LABEL: Record<PushFix, MessageKey> = {
  retry: 'common.retry',
  'use-https': 'review.fix.useHttps',
  'add-ssh-key': 'review.fix.addSshKey',
  'pull-and-push': 'review.fix.pullAndPush',
  'paste-token': 'review.fix.pasteToken',
  'enter-passphrase': 'review.fix.enterPassphrase',
  'trust-host': 'review.fix.trustHost',
  'github-sign-in': 'review.fix.githubSignIn',
  'publish-github': 'review.integrate.publish',
  'create-branch': 'review.fix.createBranch'
}

export function hostOf(url: string | undefined): string | null {
  if (!url) return null
  const m = /^[a-z][a-z0-9+.-]*:\/\/(?:[^@/]*@)?([^/:]+)/i.exec(url) ?? /^(?:[^@/]+@)?([^/:]{2,}):/.exec(url)
  return m?.[1] ?? null
}

const NAMED: [RegExp, string][] = [
  [/(^|\.)github\.com$/i, 'GitHub'],
  [/(^|\.)gitlab\.com$/i, 'GitLab'],
  [/(^|\.)bitbucket\.org$/i, 'Bitbucket']
]

export function pushHost(url: string | undefined, t: T = getT()): string {
  const host = hostOf(url)
  if (!host) return t('review.pushErr.theRemote')
  return NAMED.find(([re]) => re.test(host))?.[1] ?? host
}

export interface FailureCopy {
  title: string
  body: string | null
  tone: 'neutral' | 'error'
}

function sshRefusedBody(f: PushFailure, host: string, t: T): string {
  if (f.fixes.includes('use-https')) return t('review.pushErr.sshRefused.useHttps', { host })
  if (f.fixes.includes('github-sign-in')) return t('review.pushErr.sshRefused.signIn', { host })
  if (f.keyPath) return t('review.pushErr.sshRefused.addThisKey', { host, path: f.keyPath })
  return t('review.pushErr.sshRefused.addKey', { host })
}

function passphraseBody(f: PushFailure, t: T): string {
  if (!f.fixes.includes('enter-passphrase')) return t('review.pushErr.passphrase.unlock')
  if (f.retried) return t('review.pushErr.passphrase.wrong')
  return f.keyPath ? t('review.pushErr.passphrase.enterFor', { path: f.keyPath }) : t('review.pushErr.passphrase.enter')
}

function httpsAuthBody(f: PushFailure, host: string, t: T): string {
  if (f.retried) return t('review.pushErr.https.rejected', { host })
  if (f.fixes.includes('github-sign-in')) return t('review.pushErr.https.signIn', { host })
  if (f.fixes.includes('paste-token')) return t('review.pushErr.https.token', { host })
  return t('review.pushErr.https.terminal', { host })
}

function noRemoteBody(f: PushFailure, t: T): string {
  if (f.fixes.includes('publish-github')) return t('review.pushErr.noRemote.publish')
  if (f.fixes.includes('github-sign-in')) return t('review.pushErr.noRemote.signIn')
  return t('review.pushErr.noRemote.add')
}

function hostKeyCopy(f: PushFailure, t: T): [string, string] {
  if (f.hostKey) return [t('review.pushErr.hostKey.title', { host: f.hostKey.host }), t('review.pushErr.hostKey.check')]
  return [t('review.pushErr.hostKey.title', { host: hostOf(f.url) ?? f.remote }), t('review.pushErr.hostKey.terminal')]
}

export function failureCopy(f: PushFailure, t: T = getT()): FailureCopy {
  const h = pushHost(f.url, t)
  const r = f.remote
  const error = (title: string, body: string | null = null): FailureCopy => ({ title, body, tone: 'error' })
  switch (f.reason) {
    case 'ssh-key-refused':
      return error(t('review.pushErr.sshRefused.title', { host: h }), sshRefusedBody(f, h, t))
    case 'ssh-passphrase':
      return error(t('review.pushErr.passphrase.title'), passphraseBody(f, t))
    case 'host-key-unknown':
      return error(...hostKeyCopy(f, t))
    case 'https-auth':
      return error(t('review.pushErr.https.title', { host: h }), httpsAuthBody(f, h, t))
    case 'no-access':
      return error(t('review.pushErr.noAccess'))
    case 'behind':
      return error(t('review.pushErr.behind.title', { remote: r }), t('review.pushErr.behind.body'))
    case 'pull-conflict':
      return error(t('review.pushErr.conflict.title'), t('review.pushErr.conflict.body'))
    case 'hook-rejected':
      return error(t('review.pushErr.hookRejected', { remote: r }))
    case 'no-remote':
      return error(t('review.pushErr.noRemote.title'), noRemoteBody(f, t))
    case 'detached':
      return error(t('review.pushErr.detached.title'), t('review.pushErr.detached.body'))
    case 'offline':
      return {
        title: t('review.pushErr.offline.title', { remote: r }),
        body: t('review.pushErr.offline.body'),
        tone: 'neutral'
      }
    case 'other':
      return error(t('review.pushErr.other'))
  }
}
