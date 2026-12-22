// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BoardActor, BoardOutput, BoardStageRecord } from '@shared/protocol'
import { useT } from '../../../i18n'
import { FileTypeIcon } from '../../icons/fileType'
import { copyText } from '../../lib/clipboard'
import { relTime } from '../../lib/rel-time'
import { assertNever } from '../../lib/assertNever'
import { useBoardHost } from '../board-host'
import { boardOutputRow } from './board-item-outputs'
import { BoardItemGlyph } from './BoardItemGlyphs'

export function useActorName(): (actor: BoardActor) => string {
  const t = useT()
  return (actor) => (actor.kind === 'user' ? t('board.you') : actor.name)
}

function OutputRow({ output }: { output: BoardOutput }) {
  const t = useT()
  const host = useBoardHost()
  const row = boardOutputRow(output)
  switch (row.kind) {
    case 'file':
      return (
        <button className="bdi-out" data-tip={t('board-item.note.openFile')} onClick={() => host.openFile(row.path)}>
          <FileTypeIcon name={row.name} />
          <span className="bdi-path">{row.path}</span>
        </button>
      )
    case 'commit':
      return (
        <button className="bdi-out" data-tip={t('board-item.note.copy', { name: row.sha })} onClick={() => void copyText(output.kind === 'commit' ? output.sha : row.sha)}>
          <BoardItemGlyph kind="commit" />
          <span className="bdi-sha">{row.sha}</span>
          {row.subject && <span className="bdi-sub">{row.subject}</span>}
        </button>
      )
    case 'branch':
      return (
        <button className="bdi-out" data-tip={t('board-item.note.copy', { name: row.name })} onClick={() => void copyText(row.name)}>
          <BoardItemGlyph kind="branch" />
          <span className="bdi-sub">{row.name}</span>
        </button>
      )
    case 'build': {
      const path = row.path
      return (
        <button className="bdi-out" disabled={!path} data-tip={path ? t('board-item.note.showBuild') : undefined} onClick={() => path && host.showFolder(path)}>
          <BoardItemGlyph kind="build" />
          <span className="bdi-sub">{row.label}</span>
        </button>
      )
    }
    case 'tests':
      return (
        <div className="bdi-out">
          <BoardItemGlyph kind="tests" />
          <span>
            {t('board-item.note.passed', { count: row.passed })} ·{' '}
            <span className={row.failed ? 'bdi-bad' : undefined}>{t('board-item.note.failed', { count: row.failed })}</span>
          </span>
          {row.source && <span className="bdi-from">{row.source}</span>}
        </div>
      )
    case 'text':
      return <p className="bdi-txt">{row.text}</p>
    default:
      return assertNever(row)
  }
}

export function BoardItemNote({ record, now }: { record: BoardStageRecord; now: number }) {
  const t = useT()
  const nameOf = useActorName()
  return (
    <div className="bdi-note">
      {record.outputs.map((output, i) => (
        <OutputRow key={i} output={output} />
      ))}
      {record.sentBack.map((quote) => (
        <blockquote key={quote.at} className="bdi-quote">
          <p>{quote.comment}</p>
          <div className="bdi-by">{t('board-item.note.sentBack', { name: nameOf(quote.by), time: relTime(quote.at, now) })}</div>
        </blockquote>
      ))}
    </div>
  )
}
