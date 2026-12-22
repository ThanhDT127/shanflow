// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { ReactNode } from 'react'
import type { InAppPlacement, ToolScope, ToolWindowTool } from '@shared/protocol'
import { SurfaceHead, type SurfaceHeadBack } from '../components/lib/placement/SurfaceHead'
import type { PlacementWaiting } from '../components/lib/placement/PlacementSwitcher'
import type { PlacementMode } from '../components/lib/placement/mode'
import type { MessageKey } from '@shared/i18n'
import { useT } from '../i18n'

const TOOL_NAME: Record<ToolWindowTool, MessageKey> = {
  files: 'files.title',
  changes: 'files.tool.changes',
  terminal: 'files.terminal.title',
  browser: 'files.browser.title',
  tasks: 'files.tasks.title',
  board: 'board.title'
}

export function ToolWindowFrame({
  tool,
  scope,
  title,
  lead,
  aside,
  offered,
  waiting,
  actions,
  back,
  beforeBack,
  children
}: {
  tool: ToolWindowTool
  scope: ToolScope | null
  title?: ReactNode
  lead?: ReactNode
  aside?: ReactNode
  offered: InAppPlacement[]
  waiting?: PlacementWaiting | undefined
  actions?: ReactNode
  back?: SurfaceHeadBack | undefined
  beforeBack?: () => Promise<void>
  children: ReactNode
}): React.JSX.Element {
  const t = useT()
  const name = t(TOOL_NAME[tool])
  const toMain = (m: PlacementMode): void => {
    if (m === 'window' || m === 'popover' || m === 'bottom' || !scope) return
    const place = (): void => void window.api.placeTool(tool, scope, m)
    if (beforeBack) void beforeBack().then(place)
    else place()
  }
  const main = (
    <>
      <SurfaceHead
        dock
        title={
          <>
            {lead}
            <span className="tw-title">{title ?? name}</span>
          </>
        }
        actions={actions}
        placement="window"
        allowedModes={[...offered, 'window']}
        onPlacement={toMain}
        back={back}
        switcherLabel={t('files.toolPlacement', { tool: name })}
        waiting={waiting}
      />
      <div className="tw-body">{children}</div>
    </>
  )
  return (
    <div className={aside ? 'tw-frame has-aside' : 'tw-frame'} data-tool={tool}>
      {aside === undefined ? (
        main
      ) : (
        <>
          {aside && <div className="tw-aside">{aside}</div>}
          <div className="tw-main">{main}</div>
        </>
      )}
    </div>
  )
}
