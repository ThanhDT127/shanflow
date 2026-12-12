// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { VmMenu } from '../components/lib/VmMenu'
import { Gear } from '../components/icons'
import { useT } from '../i18n'

export interface ReaderOpts {
  wrap: boolean
  syncScroll: boolean
  collapse: boolean
}

export function ReaderSettingsMenu({
  opts,
  onToggle
}: {
  opts: ReaderOpts
  onToggle: (k: keyof ReaderOpts) => void
}): React.JSX.Element {
  const t = useT()
  return (
    <VmMenu
      multi
      className="set-dd"
      buttonLabel=""
      buttonIcon={<Gear />}
      rungs={[
        { id: 'wrap', label: t('review.readerSettings.wrap'), checked: opts.wrap },
        { id: 'syncScroll', label: t('review.readerSettings.sync'), checked: opts.syncScroll }
      ]}
      title={t('review.readerSettings.title')}
      label={t('review.readerSettings.title')}
      onPick={(id) => onToggle(id as keyof ReaderOpts)}
    />
  )
}
