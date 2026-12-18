// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, useState } from 'react'
import type { ClaudeRule, RuleVerdict } from '@shared/protocol'
import { getT } from '../../../i18n'
import { useStore } from '../../../store'
import { trace } from '../../lib/trace'

const api = window.api
const log = trace('settings')

export interface ClaudeRules {
  rules: ClaudeRule[] | undefined
  add(verdict: RuleVerdict, rule: string): void
  remove(rule: ClaudeRule): void
}

export function useClaudeRules(projectId: string | null): ClaudeRules {
  const [rules, setRules] = useState<ClaudeRule[] | undefined>(undefined)
  const shown = useRef(projectId)
  useEffect(() => {
    shown.current = projectId
    let live = true
    api.readClaudeRules(projectId).then(
      (r) => live && setRules(r),
      () => live && setRules([])
    )
    return () => {
      live = false
    }
  }, [projectId])

  const land = (pid: string | null, edit: Promise<ClaudeRule[]>, failed: string): void => {
    edit.then(
      (r) => shown.current === pid && setRules(r),
      () => useStore.getState().flashHint(failed, 4000)
    )
  }
  return {
    rules,
    add: (verdict, rule) => {
      if (!projectId) return
      log('write', { scope: 'project', key: 'claudeRule', verdict, rule })
      land(projectId, api.addClaudeRule(projectId, verdict, rule), getT()('settings.perm.add.failed'))
    },
    remove: (rule) => {
      log('write', { scope: projectId ? 'project' : 'app', key: 'claudeRule.remove', file: rule.file, rule: rule.rule })
      land(projectId, api.removeClaudeRule(projectId, rule), getT()('settings.perm.remove.failed'))
    }
  }
}
