// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import planYaml from './plan-guidance.yaml'
import { definePromptFile } from './loader'

const P = definePromptFile(planYaml, 'plan-guidance')

export const CLAUDE_PLAN_GUIDANCE = P.render('claude')

export const CODEX_PLAN_GUIDANCE = P.render('codex')

export const AGY_PLAN_GUIDANCE = P.render('agy')
