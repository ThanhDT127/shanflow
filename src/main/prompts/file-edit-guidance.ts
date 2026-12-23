// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import editYaml from './file-edit-guidance.yaml'
import { definePromptFile } from './loader'

const P = definePromptFile(editYaml, 'file-edit-guidance')

export const CLAUDE_FILE_EDIT_GUIDANCE = P.render('claude')
