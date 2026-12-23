// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { boardFileName, shortBoardSha, unknownOutputName } from '@shared/board/board-outputs'
import { useT } from '../../../i18n'
import { isWebLink, webSite } from '../../browser/routeLink'
import { FileTypeIcon } from '../../icons/fileType'
import { cx } from '../../controls/Button'
import { useBoardHost, type BoardHost } from '../board-host'
import { useBoardFound, type BoardFound } from './board-item-found'
import { boardCommitTitle, boardRequestName, type BoardRequestName, type BoardThing, type BoardThingRow } from './board-item-outputs'
import { BoardItemGlyph } from './BoardItemGlyphs'
import { BoardItemRemove } from './BoardItemRemove'

interface ThingFace {
  glyph: ReactNode
  kind?: Exclude<BoardThing['kind'], 'pull_request'> | BoardRequestName['kind'] | undefined
  what: ReactNode
  which?: ReactNode
  tip?: string | undefined
  open?: (() => void) | undefined
}

type Found = BoardFound | undefined

const inBrowser = (url: string): ThingFace['open'] => (isWebLink(url) ? () => void window.open(url) : undefined)

const opensFile = (host: BoardHost, found: Found): ThingFace['open'] => {
  const path = found?.path
  return path === undefined ? undefined : () => host.openFile(path)
}

function TestCounts({ passed, failed }: { passed: number; failed: number }) {
  const t = useT()
  return (
    <>
      {t('board-item.output.passed', { count: passed })} ·{' '}
      <span className={failed ? 'bdi-bad' : undefined}>{t('board-item.output.failed', { count: failed })}</span>
    </>
  )
}

function useCommitFace(): (thing: Extract<BoardThing, { kind: 'commit' }>, found: Found) => ThingFace {
  const t = useT()
  const host = useBoardHost()
  return (thing, found) => {
    const commit = found?.commit
    const sha = <code className="bdi-sha">{shortBoardSha(thing.sha)}</code>
    const subject = commit?.subject || thing.subject
    return {
      glyph: <BoardItemGlyph kind="commit" />,
      kind: 'commit',
      ...(subject ? { what: boardCommitTitle(subject), which: sha } : { what: sha }),
      ...(commit && { tip: t('board-item.output.openCommit'), open: () => host.openChange({ commit }) })
    }
  }
}

function useThingFace(itemNumber: number, { thing, numbers }: BoardThingRow): ThingFace {
  const t = useT()
  const host = useBoardHost()
  const commitFace = useCommitFace()
  const found = useBoardFound().find(({ n }) => numbers.includes(n))
  switch (thing.kind) {
    case 'file': {
      const name = boardFileName(thing.path)
      return { glyph: <FileTypeIcon name={name} />, kind: 'file', what: name, tip: thing.path, open: opensFile(host, found) }
    }
    case 'commit':
      return commitFace(thing, found)
    case 'branch': {
      const face: ThingFace = { glyph: <BoardItemGlyph kind="branch" />, kind: 'branch', what: thing.name }
      return found ? { ...face, tip: t('board-item.output.openBranch'), open: () => host.openChange({ branch: thing.name }) } : face
    }
    case 'build': {
      const face: ThingFace = { glyph: <BoardItemGlyph kind="build" />, kind: 'build', what: [thing.name, thing.version].filter(Boolean).join(' ') }
      if (!found) return { ...face, tip: thing.path }
      return { ...face, tip: t('board-item.output.showBuild'), open: () => void window.api.showBoardOutput(host.projectId!, itemNumber, found.n) }
    }
    case 'tests': {
      const { source = '' } = thing
      return {
        glyph: <BoardItemGlyph kind="tests" />,
        kind: 'tests',
        what: <TestCounts passed={thing.passed} failed={thing.failed} />,
        tip: thing.source,
        open: inBrowser(source) ?? opensFile(host, found)
      }
    }
    case 'pull_request': {
      const { kind, number } = boardRequestName(thing.url)
      return { glyph: <BoardItemGlyph kind="pull_request" />, kind, what: thing.title, which: number, tip: thing.url, open: inBrowser(thing.url) }
    }
    case 'link':
      return { glyph: <BoardItemGlyph kind="link" />, kind: 'link', what: thing.title, which: webSite(thing.url), tip: thing.url, open: inBrowser(thing.url) }
    default:
      return { glyph: null, what: unknownOutputName(thing) }
  }
}

function ThingShell({ face, line = false, children }: { face: ThingFace; line?: boolean; children: ReactNode }) {
  const Shell = face.open ? 'button' : 'div'
  return (
    <Shell className={cx('bdi-o', line && 'bdi-oline')} data-tip={face.tip} onClick={face.open}>
      {face.glyph}
      <span className="bdi-ox">{children}</span>
    </Shell>
  )
}

export interface BoardItemOutputProps {
  itemNumber: number
  row: BoardThingRow
}

export function BoardItemOutputRow({ itemNumber, row }: BoardItemOutputProps) {
  const t = useT()
  const face = useThingFace(itemNumber, row)
  const removable = row.numbers.length > 0
  return (
    <li className={removable ? 'bdi-removable' : undefined}>
      <ThingShell face={face}>
        <span className="bdi-what">{face.what}</span>
        {row.thing.about && <span className="bdi-ab">{row.thing.about}</span>}
        <span className="bdi-of">
          {face.kind && t(`board-item.output.${face.kind}`)}
          {face.which && <> {face.which}</>}
          {face.kind && row.stages.length > 0 && ' · '}
          {row.stages.join(', ')}
        </span>
      </ThingShell>
      {removable && <BoardItemRemove itemNumber={itemNumber} outputs={row.numbers} label={t('board-item.output.remove')} />}
    </li>
  )
}

export function BoardItemOutputLine({ itemNumber, row }: BoardItemOutputProps) {
  const face = useThingFace(itemNumber, row)
  return (
    <li>
      <ThingShell face={face} line>
        {face.what}
        {face.which && <span className="bdi-s"> {face.which}</span>}
      </ThingShell>
    </li>
  )
}
