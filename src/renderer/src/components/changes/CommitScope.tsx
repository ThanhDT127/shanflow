// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { FileChange } from '@shared/protocol'
import { ChangesBrowser } from './ChangesBrowser'
import { CommitBlock } from '../../review/history/CommitBlock'
import { shownDiff, type HistoryVM } from '../../review/history/historyModel'
import type { TreeMenuTarget } from '../../fileviewer/TreeRowMenu'
import type { FileMark } from './findings'
import { useT } from '../../i18n'
import { usage } from '../../usage'

export function commitFileOnScreen(history: HistoryVM): string | undefined {
  const h = history.state
  return h?.file ?? shownDiff(h)?.files[0]?.path
}

export function CommitScope({
  history,
  selectedPath,
  onRowContext,
  marks
}: {
  history: HistoryVM
  selectedPath?: string | undefined
  onRowContext?: ((t: TreeMenuTarget) => void) | undefined
  marks?: ReadonlyMap<string, FileMark> | undefined
}): React.JSX.Element {
  const t = useT()
  const diff = shownDiff(history.state)
  const files = diff?.files ?? []
  return (
    <>
      <CommitBlock history={history} />
      {files.length > 0 ? (
        <ChangesBrowser
          files={files}
          selectedPath={selectedPath}
          onSelect={(f: FileChange) => {
            usage.count('gitHistory.fileOpened')
            history.openFile(f.path)
          }}
          onRowContext={onRowContext}
          marks={marks}
        />
      ) : (
        <div className="flist">{diff && <div className="empty">{t('review.history.noFiles')}</div>}</div>
      )}
    </>
  )
}
