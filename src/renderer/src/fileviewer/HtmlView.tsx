// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { createElement, useEffect, useState } from 'react'
import type { FileContent } from '@shared/protocol'
import type { LineRange } from './fileFind'
import { trace } from '../components/lib/trace'
import { buildSandboxedSrcDoc } from '../components/lib/sandboxedSrcDoc'
import { htmlNeedsMultiFile } from './htmlDeps'
import { CodeView } from './CodeView'
import type { GitLines } from './gitMarks'
import { PopOut } from '../components/icons'
import { useT } from '../i18n'

const log = trace('fileviewer')

export function HtmlView({
  content,
  preview,
  wrap,
  scrollRef,
  find,
  canWebview = false,
  onOpenWindow,
  git
}: {
  content: FileContent
  preview: boolean
  wrap?: boolean | undefined
  scrollRef: React.RefObject<HTMLElement | null>
  find?: { byLine: Map<number, LineRange[]>; activeLine: number | undefined } | undefined
  canWebview?: boolean | undefined
  onOpenWindow?: (() => void) | undefined
  git?: GitLines | undefined
}): React.JSX.Element {
  const t = useT()
  const [demoUrl, setDemoUrl] = useState<string | null>(null)
  useEffect(() => {
    log('html-render', { mode: preview ? 'preview' : 'code', canWebview })
  }, [preview, canWebview])
  useEffect(() => {
    if (!preview || !canWebview) return setDemoUrl(null)
    let live = true
    window.api.mountDemo(content.path).then((m) => live && setDemoUrl(m.url))
    return () => {
      live = false
    }
  }, [preview, canWebview, content.path])

  if (!preview)
    return (
      <CodeView
        content={content}
        wrap={wrap}
        scrollRef={scrollRef}
        matchesByLine={find?.byLine}
        focusLine={find?.activeLine}
        git={git}
      />
    )

  if (canWebview && demoUrl)
    return (
      <div className="fv-html">
        {createElement('webview', { className: 'fv-webview', partition: 'demo', src: demoUrl })}
      </div>
    )

  if (!canWebview && htmlNeedsMultiFile(content.text ?? ''))
    return (
      <div className="fv-html">
        <div className="fv-html-winonly">
          <div className="wt">{t('files.html.winOnly.title')}</div>
          <div className="ws">{t('files.html.winOnly.body')}</div>
          {onOpenWindow && (
            <button type="button" className="fv-notice-act" onClick={onOpenWindow}>
              <PopOut /> {t('files.quick.openWindow.tip')}
            </button>
          )}
        </div>
      </div>
    )

  const doc = buildSandboxedSrcDoc(content.text ?? '', { scripts: true })
  return (
    <div className="fv-html">
      <iframe className="fv-html-preview" title={t('files.html.preview')} srcDoc={doc.srcDoc} sandbox={doc.sandbox} />
    </div>
  )
}
