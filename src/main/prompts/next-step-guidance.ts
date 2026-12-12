// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import nextStepYaml from './next-step-guidance.yaml'
import { definePromptFile } from './loader'

const P = definePromptFile(nextStepYaml, 'next-step-guidance')

export const NEXT_STEP_GUIDANCE = P.render('wrap-up')
