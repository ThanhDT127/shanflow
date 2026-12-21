// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useMermaidSvg } from '../../../fileviewer/Mermaid'
import { Check, Copy, ExpandArrows, PopOut } from '../../icons'
import { useCopyFeedback } from '../../lib/clipboard'
import { isCmdOrCtrl } from '../../lib/keyboard'
import { openDiagramWindow, useExpandDiagram } from './diagramOpen'
import { openTargetProps } from './openTarget'
import { useT } from '../../../i18n'

function UndrawnDiagram({ source }: { source: React.ReactNode }) {
  const t = useT()
  return (
    <details className="md-mermaid-failed">
      <summary>{t('thread.mermaid.failed')}</summary>
      {source}
    </details>
  )
}

const openDrawn = (chart: string, expand: (chart: string) => void) => (e: { metaKey: boolean; ctrlKey: boolean }): void =>
  isCmdOrCtrl(e) ? openDiagramWindow(chart) : expand(chart)

function CopySource({ chart }: { chart: string }) {
  const t = useT()
  const { copied, copy } = useCopyFeedback(() => chart)
  return (
    <button
      type="button"
      className="mmd-act"
      data-tip={t('thread.mermaid.copySource')}
      aria-label={copied ? t('common.copied') : t('thread.mermaid.copySourceLabel')}
      onClick={copy}
    >
      {copied ? <Check /> : <Copy />}
    </button>
  )
}

export function MermaidBlock({ chart, source }: { chart: string; source: React.ReactNode }) {
  const t = useT()
  const { svg, error } = useMermaidSvg(chart)
  const expand = useExpandDiagram()
  if (error) return <UndrawnDiagram source={source} />
  if (svg == null) return <>{source}</>
  const open = expand && openDrawn(chart, expand)
  return (
    <div className="md-mermaid mmd-frame" data-src={chart} data-lang="mermaid">
      <div
        className={expand ? 'md-mermaid-svg zoom' : 'md-mermaid-svg'}
        {...(open ? openTargetProps(t('thread.mermaid.noun'), open) : {})}
        onClick={open ? (e) => window.getSelection()!.isCollapsed && open(e) : undefined}
      >
        <div dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
      <div className="mmd-tools">
        {expand && (
          <button
            type="button"
            className="mmd-act"
            data-tip={t('thread.mermaid.expand')}
            aria-label={t('thread.mermaid.expandLabel')}
            onClick={() => expand(chart)}
          >
            <ExpandArrows />
          </button>
        )}
        <button
          type="button"
          className="mmd-act"
          data-tip={t('thread.mermaid.openWindow')}
          aria-label={t('thread.mermaid.openWindowLabel')}
          onClick={() => openDiagramWindow(chart)}
        >
          <PopOut />
        </button>
        <CopySource chart={chart} />
      </div>
    </div>
  )
}
