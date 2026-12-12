// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { DiffIgnore } from '@shared/protocol'
import type { MessageKey } from '@shared/i18n'
import { VmMenu } from '../components/lib/VmMenu'
import { useT } from '../i18n'

const IGNORE_VALUE: Record<DiffIgnore, MessageKey> = {
  none: 'review.ignore.none',
  space: 'review.ignore.space',
  blank: 'review.ignore.blank',
  all: 'review.ignore.all'
}

export function IgnoreWhitespaceMenu({
  ignore,
  onIgnore
}: {
  ignore: DiffIgnore
  onIgnore: (i: DiffIgnore) => void
}): React.JSX.Element {
  const t = useT()
  const space = ignore === 'space' || ignore === 'all'
  const blank = ignore === 'blank' || ignore === 'all'
  const combine = (sp: boolean, bl: boolean): DiffIgnore =>
    sp && bl ? 'all' : sp ? 'space' : bl ? 'blank' : 'none'
  return (
    <VmMenu
      multi
      className={`ws-dd${ignore !== 'none' ? ' on' : ''}`}
      tag={t('review.ignore.tag')}
      buttonLabel={t(IGNORE_VALUE[ignore])}
      rungs={[
        { id: 'space', label: t('review.ignore.space'), checked: space },
        { id: 'blank', label: t('review.ignore.blank'), checked: blank }
      ]}
      title={t('review.ignore.title')}
      label={t('review.ignore.title')}
      onPick={(id) => onIgnore(id === 'space' ? combine(!space, blank) : combine(space, !blank))}
    />
  )
}
