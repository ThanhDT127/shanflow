// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync } from 'fs'
import { basename, join } from 'path'
import type { Board, BoardHistoryLine } from '@shared/protocol'
import { freshBoard } from '@shared/board/board-defaults'
import type { BoardStore } from '../ports/board-store'
import { atomicWriteSync, keepCorruptFileAside, loadJsonFileSync } from '../platform/atomic-write'

function isBoard(value: unknown): value is Board {
  if (typeof value !== 'object' || value === null) return false
  const { version, items, stages, types } = value as Partial<Board>
  return version === 1 && Array.isArray(items) && Array.isArray(stages) && Array.isArray(types)
}

function parseHistoryLine(text: string): BoardHistoryLine | undefined {
  try {
    return JSON.parse(text) as BoardHistoryLine
  } catch {
    return undefined
  }
}

const PROJECT_PATH_FILE = 'project-path'

function readProjectPath(folder: string): string | undefined {
  const file = join(folder, PROJECT_PATH_FILE)
  return existsSync(file) ? readFileSync(file, 'utf8') : undefined
}

export class BoardJsonStore implements BoardStore {
  private readonly pathsWritten = new Map<string, string>()

  public constructor(
    private readonly root: string,
    private readonly projectPath: (projectId: string) => string | undefined = () => undefined
  ) {}

  public load(projectId: string): Board {
    const folder = this.folder(projectId)
    if (!existsSync(folder)) this.adoptRemovedProjectFolder(projectId, folder)
    const file = join(folder, 'board.json')
    const loaded = loadJsonFileSync<unknown>(file)
    if (!loaded.present) return freshBoard()
    if (isBoard(loaded.value)) return loaded.value
    keepCorruptFileAside(file)
    return freshBoard()
  }

  public save(projectId: string, board: Board): void {
    const folder = this.folder(projectId)
    mkdirSync(folder, { recursive: true })
    atomicWriteSync(join(folder, 'board.json'), JSON.stringify(board))
    const path = this.projectPath(projectId)
    if (path === undefined || this.pathsWritten.get(projectId) === path) return
    if (readProjectPath(folder) !== path) atomicWriteSync(join(folder, PROJECT_PATH_FILE), path)
    this.pathsWritten.set(projectId, path)
  }

  public appendHistory(projectId: string, lines: readonly BoardHistoryLine[]): void {
    const folder = this.folder(projectId)
    mkdirSync(folder, { recursive: true })
    appendFileSync(join(folder, 'history.jsonl'), lines.map((l) => JSON.stringify(l) + '\n').join(''))
  }

  public readHistory(projectId: string, itemId: string, limit?: number): BoardHistoryLine[] {
    const file = join(this.folder(projectId), 'history.jsonl')
    if (!existsSync(file)) return []
    const raw = readFileSync(file, 'utf8').split('\n')
    const lines: BoardHistoryLine[] = []
    for (let i = raw.length - 1; i >= 0 && (limit === undefined || lines.length < limit); i--) {
      const line = raw[i]!.includes(itemId) ? parseHistoryLine(raw[i]!) : undefined
      if (line?.itemId === itemId) lines.push(line)
    }
    return lines
  }

  private adoptRemovedProjectFolder(projectId: string, folder: string): void {
    const path = this.projectPath(projectId)
    if (path === undefined || !existsSync(this.root)) return
    const removed = readdirSync(this.root).find((id) => readProjectPath(join(this.root, id)) === path)
    if (removed !== undefined) renameSync(join(this.root, removed), folder)
  }

  private folder(projectId: string): string {
    if (!projectId || basename(projectId) !== projectId) throw new Error(`Not a project id: ${projectId}`)
    return join(this.root, projectId)
  }
}
