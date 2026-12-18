// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
export interface ClaudeSkillCatalog {
  engineSkills(cwd: string): string[]
  noteInit(cwd: string, names: string[]): void
}
