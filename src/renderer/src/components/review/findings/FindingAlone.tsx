// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import { useStore } from '../../../store'
import { openAtRef } from '../../lib/openFile'
import type { ChangesFinding } from '../../changes/findings'
import { FindingCard } from './FindingCard'
import type { FindingsView } from './useFindingsView'
import { useT } from '../../../i18n'
import { richT } from '../../../i18n/rich'

const baseName = (path: string): string => path.slice(path.lastIndexOf('/') + 1)

export function openFinding(sessionId: string, it: ChangesFinding, away: string | undefined): void {
  if (away) void openAtRef({ sessionId, ref: away, path: it.path, line: it.line })
  else useStore.getState().browseFile(it.path, it.line)
}

export function UnlistedIdent({ path }: { path: string }) {
  const t = useT()
  return (
    <span className="fname" data-tip={path}>
      <span className="b">{baseName(path)}</span>
      <span className="kind">{t('review.file.notChanged')}</span>
    </span>
  )
}

export function FindingAlone({
  it,
  v,
  sessionId,
  onPick,
  foot,
  ownHead
}: {
  it: ChangesFinding
  v: FindingsView
  sessionId: string
  onPick: (id: string) => void
  foot: ReactNode
  ownHead: boolean
}) {
  const t = useT()
  const link = (
    <button type="button" className="crc-lnk" onClick={() => openFinding(sessionId, it, v.away)}>
      {t('review.finding.openAt', { file: baseName(it.path), line: String(it.line) })}
    </button>
  )
  return (
    <div className="review-diff reader crc-alone">
      {ownHead && (
        <div className="bar">
          <div className="row r1">
            <UnlistedIdent path={it.path} />
          </div>
        </div>
      )}
      <div className="crc-nid">
        {!v.hidden && <FindingCard it={it} v={v} sessionId={sessionId} onPick={onPick} />}
        <span>
          {v.away
            ? richT(t, 'review.finding.readOn', { link }, { branch: v.away })
            : richT(t, 'review.finding.readInFiles', { link })}
        </span>
      </div>
      {foot}
    </div>
  )
}
