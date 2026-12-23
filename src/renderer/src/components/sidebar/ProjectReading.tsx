// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useT } from '../../i18n'

export function ProjectReading() {
  const t = useT()
  return (
    <>
      <div className="scan-note">
        <svg fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        {t('chrome.project.reading')}
      </div>
      {[60, 74, 46].map((w) => (
        <div className="s-skel" key={w}>
          <span className="sk-dot skeleton" />
          <span className="sk-bar skeleton" style={{ width: `${w}%` }} />
        </div>
      ))}
    </>
  )
}
