// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from '../../store'
import { BgTasksSurface } from '../agents/BgTasksSurface'
import { TerminalSurface } from './terminal/TerminalSurface'
import { FacetPanel } from './FacetPanel'
import { FilesPane } from '../../fileviewer/FilesPane'
import { BrowserSurface } from '../browser/BrowserSurface'
import { DetailsSurface } from '../details/DetailsSurface'
import { AsidesDock } from '../AsidesView'
import { BoardPanel } from '../board/BoardPanel'
import { ToolEdge } from '../lib/placement/ToolEdge'
import { dockTool } from '../../dockTool'
import { dockLiveTargets } from '../../dockGeometry'

const OTHER_FACETS: ReadonlySet<string> = new Set(['files', 'browser', 'details', 'asides', 'terminal', 'board'])

const dockPane = (): HTMLElement | null => document.querySelector('.dock-right > .panel')

function DockEdge(): React.JSX.Element {
  const tool = useStore(dockTool)
  return <ToolEdge className="panel-resizer" tool={tool} slot="dock" pane={dockPane} targets={dockLiveTargets} />
}

export function PanelBody({ reviewDocked, tasksFacet }: { reviewDocked: boolean; tasksFacet: boolean }): React.JSX.Element {
  const panelFacet = useStore((s) => s.panelFacet)
  const changes = reviewDocked || (!tasksFacet && !OTHER_FACETS.has(panelFacet))
  const content =
    changes ? (
      <FacetPanel />
    ) : tasksFacet ? (
      <BgTasksSurface />
    ) : panelFacet === 'files' ? (
      <FilesPane placement="dock" />
    ) : panelFacet === 'browser' ? (
      <BrowserSurface placement="dock" />
    ) : panelFacet === 'details' ? (
      <DetailsSurface placement="dock" />
    ) : panelFacet === 'asides' ? (
      <AsidesDock />
    ) : panelFacet === 'board' ? (
      <BoardPanel placement="dock" />
    ) : (
      <TerminalSurface placement="dock" />
    )
  return (
    <>
      <DockEdge />
      {content}
    </>
  )
}
