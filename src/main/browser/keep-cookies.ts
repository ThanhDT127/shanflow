// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AppSettings } from '@shared/protocol'
import { keepsCookies } from '@shared/browser-levels'
import type { KeepCookies, ProjectStore } from '../ports'

export class ProjectKeepCookies implements KeepCookies {
  public constructor(
    private readonly projects: Pick<ProjectStore, 'findProjectByPath'>,
    private readonly settings: { getSettings(): AppSettings }
  ) {}

  public keeps(projectPath: string): boolean {
    return keepsCookies(this.projects.findProjectByPath(projectPath), this.settings.getSettings())
  }
}
