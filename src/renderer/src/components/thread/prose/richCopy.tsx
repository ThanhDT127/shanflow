// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { copyText } from '../../lib/clipboard'
import { classifyMdUrl } from './fileLink'
import { remarkChatBreaks } from './remark-chat-breaks'

const REMARK_PLUGINS = [remarkGfm, remarkChatBreaks]

const PLAIN: Components = {
  a: ({ href, children }) => (href && classifyMdUrl(href).kind === 'web' ? <a href={href}>{children}</a> : <>{children}</>),
  img: ({ alt }) => <>{alt}</>,
  code: ({ children }) => <code>{children}</code>,
  th: ({ children }) => <th>{children}</th>,
  td: ({ children }) => <td>{children}</td>
}

async function markdownHtml(markdown: string): Promise<Blob> {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const html = renderToStaticMarkup(
    <Markdown remarkPlugins={REMARK_PLUGINS} components={PLAIN}>
      {markdown}
    </Markdown>
  )
  return new Blob([html], { type: 'text/html' })
}

export async function copyRich(markdown: string, html: Blob | Promise<Blob>): Promise<boolean> {
  if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) return copyText(markdown)
  try {
    const plain = new Blob([markdown], { type: 'text/plain' })
    await navigator.clipboard.write([new ClipboardItem({ 'text/plain': plain, 'text/html': html })])
    return true
  } catch {
    return copyText(markdown)
  }
}

export const copyMarkdown = (markdown: string): Promise<boolean> => copyRich(markdown, markdownHtml(markdown))
