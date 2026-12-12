// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { Code, RenderedPage } from '../components/icons'
import { useT } from '../i18n'

export function FacesPair({
  rendered,
  onShow,
  rule = true
}: {
  rendered: boolean
  onShow: (asRendered: boolean) => void
  rule?: boolean | undefined
}): React.JSX.Element {
  const t = useT()
  return (
    <>
      <div className="seg faces" role="group" aria-label={t('files.faces.label')}>
        <button
          className={rendered ? 'active' : ''}
          data-tip={t('files.faces.rendered')}
          aria-label={t('files.faces.rendered')}
          aria-pressed={rendered}
          onClick={() => onShow(true)}
        >
          <RenderedPage />
        </button>
        <button
          className={rendered ? '' : 'active'}
          data-tip={t('files.faces.raw')}
          aria-label={t('files.faces.raw')}
          aria-pressed={!rendered}
          onClick={() => onShow(false)}
        >
          <Code />
        </button>
      </div>
      {rule && <span className="qv-rule" aria-hidden="true" />}
    </>
  )
}
