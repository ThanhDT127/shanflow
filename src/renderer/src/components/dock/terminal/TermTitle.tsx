// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { TerminalInfo } from '@shared/protocol'
import { RenameableName } from '../../lib/RenameableName'
import { exitTitle } from './termHosts'
import { Facts } from '../../lib/FactDot'
import { WorktreeTag } from './WorktreeTag'
import { useT } from '../../../i18n'

export function TermTitle({ info, onRename }: { info: TerminalInfo; onRename: (name: string) => void }): React.JSX.Element {
  const t = useT()
  const { exit } = info
  const crashed = exit != null && exit.code != null && exit.code !== 0
  return (
    <>
      <RenameableName
        name={info.name}
        editTitle={t('files.terminal.rename')}
        onCommit={onRename}
        after={<WorktreeTag name={info.worktree} bare={info.worktree === info.name} />}
      />
      {exit && (
        <span className="td-out">
          <span className={`exit-tag${crashed ? ' crash' : ''}`}>
            <Facts text={exitTitle(exit.code)} />
          </span>
        </span>
      )}
    </>
  )
}
