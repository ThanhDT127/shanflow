// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardItem, BoardNamed, BoardOutput, BoardOutputFound, GitCommit } from '@shared/protocol'
import { boardItemOutputs } from '@shared/board/board-outputs'
import type { ChangesService } from '../ports/changes-service'

export interface BoardOutputPlaces {
  readonly projectFolder: string
  sessionFolder(sessionId: string): string | undefined
  findPath(path: string, folder: string): { path: string; kind: 'file' | 'dir' } | null
  readonly git: Pick<ChangesService, 'listBranches' | 'commitsNamed'>
}

type Found = Omit<BoardOutputFound, 'n'> | undefined

function foundPath(places: BoardOutputPlaces, by: string | undefined, path: string | undefined, kinds: readonly ('file' | 'dir')[]): Found {
  if (!path) return undefined
  const session = by === undefined ? undefined : places.sessionFolder(by)
  for (const folder of session ? [places.projectFolder, session] : [places.projectFolder]) {
    const found = places.findPath(path, folder)
    if (found && kinds.includes(found.kind)) return { path: found.path }
  }
  return undefined
}

export async function findBoardNames(words: string[], places: BoardOutputPlaces): Promise<BoardNamed[]> {
  const commits = await places.git.commitsNamed(places.projectFolder, words)
  return words.flatMap((word) => {
    const commit = commits.get(word)
    const found = commit ? { commit } : foundPath(places, undefined, word, ['file'])
    return found ? [{ word, ...found }] : []
  })
}

export async function findBoardOutputs(item: BoardItem, places: BoardOutputPlaces): Promise<BoardOutputFound[]> {
  const { git, projectFolder } = places
  const outputs = boardItemOutputs(item)
  const hashes = outputs.flatMap((output) => (output.kind === 'commit' ? [output.sha] : []))
  const [commits, branches] = await Promise.all([
    hashes.length ? git.commitsNamed(projectFolder, hashes) : new Map<string, GitCommit>(),
    outputs.some((output) => output.kind === 'branch') ? git.listBranches(projectFolder) : []
  ])

  const found = (output: BoardOutput): Found => {
    switch (output.kind) {
      case 'file':
        return foundPath(places, output.by, output.path, ['file'])
      case 'build':
        return foundPath(places, output.by, output.path, ['file', 'dir'])
      case 'tests':
        return foundPath(places, output.by, output.source, ['file'])
      case 'commit':
        return commits.has(output.sha) ? { commit: commits.get(output.sha) } : undefined
      case 'branch':
        return branches.some((branch) => branch.name === output.name) ? {} : undefined
      default:
        return undefined
    }
  }

  return outputs.flatMap((output) => {
    const what = found(output)
    return what ? [{ n: output.n, ...what }] : []
  })
}
