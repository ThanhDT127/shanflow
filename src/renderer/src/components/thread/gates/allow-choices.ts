// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { PermissionDecision, PermissionRequest } from '@shared/protocol'
import type { MessageKey } from '@shared/i18n'
import { getT } from '../../../i18n'
import { fileCount, grantsNetwork, isClaudeEdit, toolLabel } from './approval-copy'

export interface ScopeLine {
  lead: string
  code?: string
  tail: string
}

export interface ScopeItem {
  decision: PermissionDecision
  label: string
  line: ScopeLine
  apart?: true
}

const CODE = '\u2063'

const isCommand = (request: PermissionRequest): boolean =>
  !request.stdin &&
  (request.approvalKind === 'command' || (request.approvalKind === undefined && request.toolName === 'Bash'))

type Noun = { key: MessageKey; code?: string }

function grantNoun(request: PermissionRequest): Noun {
  if (isCommand(request))
    return request.commandPrefix ? { key: 'thread.allow.noun.code', code: request.commandPrefix } : { key: 'thread.allow.noun.command' }
  switch (request.approvalKind) {
    case 'command':
      return { key: 'thread.allow.noun.input' }
    case 'fileChange':
      return { key: fileCount(request) === 1 ? 'thread.allow.noun.editFile' : 'thread.allow.noun.editFiles' }
    case 'network':
      return { key: 'thread.allow.noun.host' }
    case 'permissions':
      return { key: grantsNetwork(request) ? 'thread.allow.noun.network' : 'thread.allow.noun.moreAccess' }
    case 'mcpTool':
      return { key: 'thread.allow.noun.tool' }
    case 'browserSite':
      return { key: 'thread.allow.noun.site' }
    case 'browserScript':
      return { key: 'thread.allow.noun.scripts' }
    case 'browserUpload':
      return { key: 'thread.allow.noun.uploads' }
    case 'terminal':
      return { key: 'thread.allow.noun.terminals' }
    default:
      return request.toolName === 'SandboxNetworkAccess'
        ? { key: 'thread.allow.noun.host' }
        : { key: 'thread.allow.noun.code', code: toolLabel(request.toolName) }
  }
}

function onceKey(request: PermissionRequest): MessageKey {
  if (isCommand(request)) return 'thread.allow.once.command'
  if (isClaudeEdit(request)) return 'thread.allow.once.edit'
  switch (request.approvalKind) {
    case 'command':
      return 'thread.allow.once.input'
    case 'fileChange':
      return fileCount(request) === 1 ? 'thread.allow.once.edit' : 'thread.allow.once.edits'
    case 'browserSite':
      return 'thread.allow.once.page'
    case 'browserScript':
      return 'thread.allow.once.script'
    case 'browserUpload':
      return 'thread.allow.once.upload'
    default:
      return 'thread.allow.once.request'
  }
}

function scopeLine(text: string, code?: string): ScopeLine {
  const at = text.indexOf(CODE)
  return at < 0 || code === undefined ? { lead: text, tail: '' } : { lead: text.slice(0, at), code, tail: text.slice(at + 1) }
}

function nounLine(key: MessageKey, noun: Noun, params: Record<string, string> = {}): ScopeLine {
  const t = getT()
  return scopeLine(t(key, { ...params, noun: t(noun.key, { code: CODE }) }), noun.code)
}

export const lineText = (line: ScopeLine): string => `${line.lead}${line.code ?? ''}${line.tail}`

export function allowChoices(
  request: PermissionRequest,
  span = getT()('thread.allow.thisSession')
): { primary: ScopeItem; items: ScopeItem[] } {
  const t = getT()
  if (request.approvalKind === 'browserProfile')
    return { primary: { decision: 'allow-session', label: t('common.allow'), line: scopeLine(t('thread.extAsk.use', { name: request.summary })) }, items: [] }
  const once: ScopeItem = {
    decision: 'allow-once',
    label: t('thread.approval.allowOnce'),
    line: scopeLine(t(onceKey(request)))
  }
  if (isClaudeEdit(request)) {
    return {
      primary: {
        decision: 'allow-session',
        label: t('thread.allow.label.session'),
        line: scopeLine(t('thread.allow.line.acceptEdits'))
      },
      items: [
        once,
        { decision: 'allow-turn', label: t('thread.allow.label.turn'), line: scopeLine(t('thread.allow.line.allEdits')) }
      ]
    }
  }
  const noun = grantNoun(request)
  const turn: ScopeItem[] =
    request.canTurn === false
      ? []
      : [{ decision: 'allow-turn', label: t('thread.allow.label.turn'), line: nounLine('thread.allow.line.turn', noun) }]
  if (request.canSession === false) return { primary: once, items: turn }
  const primary: ScopeItem = {
    decision: 'allow-session',
    label: t('thread.allow.label.session'),
    line: nounLine('thread.allow.line.session', noun, { span })
  }
  const all: ScopeItem[] = isCommand(request)
    ? [
        {
          decision: 'allow-all-commands',
          label: t('thread.allow.label.allCommands'),
          line: scopeLine(t('thread.allow.line.everyCommand')),
          apart: true
        }
      ]
    : []
  return { primary, items: [once, ...turn, ...all] }
}
