// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardActor, BoardItem, BoardLink, BoardOutput, BoardOutputDraft } from '@shared/protocol'

const NAME_CHARS = 80

const oneLine = (text: string): string => text.trim().replace(/\s+/g, ' ')

export const shortBoardSha = (sha: string): string => sha.slice(0, 7)

export const boardFileName = (path: string): string => path.split(/[\\/]/).pop() || path

export const boardItemOutputs = (item: BoardItem): BoardOutput[] => Object.values(item.stages).flatMap((record) => record.outputs)

const highestNumberUsed = (item: BoardItem): number =>
  Math.max(item.lastOutput ?? 0, ...boardItemOutputs(item).map((output) => output.n || 0))

export function newBoardOutputs(item: BoardItem, actor: BoardActor, drafts: readonly BoardOutputDraft[]): BoardOutput[] {
  const from = highestNumberUsed(item) + 1
  const by = actor.kind === 'session' ? { by: actor.sessionId } : {}
  return drafts.map((draft, i) => ({ ...draft, about: oneLine(draft.about ?? '') || undefined, n: from + i, ...by }))
}

export function numberBoardOutputs(item: BoardItem): BoardItem {
  if (boardItemOutputs(item).every((output) => output.n)) return item
  let n = highestNumberUsed(item)
  const stages = Object.entries(item.stages).map(([id, record]) => {
    const outputs = record.outputs.map((output) => (output.n ? output : { ...output, n: ++n }))
    return [id, { ...record, outputs }] as const
  })
  return { ...item, stages: Object.fromEntries(stages) }
}

function outputValue(output: BoardOutputDraft): string {
  switch (output.kind) {
    case 'file':
      return output.path
    case 'commit':
      return output.sha
    case 'branch':
      return output.name
    case 'pull_request':
    case 'link':
      return output.url
    case 'build':
      return [output.name, output.version, output.path].join('\n')
    case 'tests':
      return [output.passed, output.failed, output.source].join('\n')
    case 'text':
      return output.text
    default:
      return JSON.stringify(output)
  }
}

export function sameBoardOutput(a: BoardOutputDraft, b: BoardOutputDraft): boolean {
  if (a.kind !== b.kind) return false
  const [x, y] = [outputValue(a), outputValue(b)]
  return a.kind === 'commit' ? x.startsWith(y) || y.startsWith(x) : x === y
}

export function boardLinkedOutput({ kind, ref }: BoardLink): BoardOutputDraft | undefined {
  if (kind === 'commit') return { kind, sha: ref }
  return kind === 'branch' ? { kind, name: ref } : undefined
}

function outputWords(output: BoardOutput): { name: string; detail?: string | undefined } {
  switch (output.kind) {
    case 'file':
      return { name: boardFileName(output.path), detail: output.path }
    case 'commit':
      return { name: shortBoardSha(output.sha), detail: output.sha }
    case 'branch':
      return { name: output.name, detail: output.name }
    case 'pull_request':
    case 'link':
      return { name: output.title, detail: output.url }
    case 'build':
      return { name: [output.name, output.version].filter(Boolean).join(' '), detail: output.path }
    case 'tests':
      return { name: `${output.passed} passed, ${output.failed} failed`, detail: output.source }
    case 'text':
      return { name: output.text, detail: output.text }
    default:
      return { name: unknownOutputName(output) }
  }
}

export function unknownOutputName(output: object): string {
  const { title, name, path, url, kind } = output as Record<string, unknown>
  return String(title ?? name ?? path ?? url ?? kind)
}

export function removedBoardOutput(output: BoardOutput): { name: string; detail?: string | undefined } {
  const { name, detail } = outputWords(output)
  const line = oneLine(name)
  return { name: line.length > NAME_CHARS ? `${line.slice(0, NAME_CHARS - 1)}…` : line, detail: detail === line ? undefined : detail }
}

export function withoutBoardOutputs(item: BoardItem, removed: readonly BoardOutput[]): BoardItem {
  const kept = boardItemOutputs(item).filter((output) => !removed.includes(output))
  const names = (outputs: readonly BoardOutput[], link: BoardLink): boolean => {
    const linked = boardLinkedOutput(link)
    return !!linked && outputs.some((output) => sameBoardOutput(output, linked))
  }
  const stages = Object.entries(item.stages).map(([id, record]) => [id, { ...record, outputs: record.outputs.filter((o) => kept.includes(o)) }] as const)
  const links = item.links.filter((link) => !names(removed, link) || names(kept, link))
  return { ...item, stages: Object.fromEntries(stages), lastOutput: highestNumberUsed(item), links }
}
