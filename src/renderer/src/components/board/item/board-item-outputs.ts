// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardOutput } from '@shared/protocol'
import { shortBoardSha } from './board-item-links'

export type BoardOutputRow =
  | { kind: 'file'; path: string; name: string }
  | { kind: 'commit'; sha: string; subject?: string | undefined }
  | { kind: 'branch'; name: string }
  | { kind: 'build'; label: string; path?: string | undefined }
  | { kind: 'tests'; passed: number; failed: number; source?: string | undefined }
  | { kind: 'text'; text: string }

export function boardOutputRow(output: BoardOutput): BoardOutputRow {
  switch (output.kind) {
    case 'file':
      return { kind: 'file', path: output.path, name: output.path.split(/[\\/]/).pop() ?? output.path }
    case 'commit':
      return { kind: 'commit', sha: shortBoardSha(output.sha), subject: output.subject }
    case 'build':
      return { kind: 'build', label: [output.name, output.version].filter(Boolean).join(' '), path: output.path }
    case 'tests':
      return { kind: 'tests', passed: output.passed, failed: output.failed, source: output.source }
    case 'branch':
    case 'text':
      return output
  }
}
