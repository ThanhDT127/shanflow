// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { BrowserPage } from '@shared/protocol'
import { ListToggle } from './ListToggle'
import { PageList } from './PageList'
import { useT } from '../../i18n'

export function PageColumn({ sessionId, pages, selected }: { sessionId: string; pages: BrowserPage[]; selected: string | null }): React.JSX.Element {
  const t = useT()
  return (
    <aside className="bw-col" aria-label={t('files.browser.pages')}>
      <div className="ladder-head dock">
        <ListToggle />
        <span className="nm">{t('files.browser.title')}</span>
      </div>
      <PageList sessionId={sessionId} pages={pages} selected={selected} />
    </aside>
  )
}
