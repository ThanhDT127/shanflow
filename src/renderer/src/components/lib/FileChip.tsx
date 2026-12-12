// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { FileDoc } from '../icons'
import { useT } from '../../i18n'

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  const units = ['KB', 'MB', 'GB']
  let v = n / 1024
  let i = 0
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${units[i]}`
}

export function FileChip({
  name,
  size,
  onRemove,
  onOpen
}: {
  name: string
  size?: number
  onRemove?: () => void
  onOpen?: ((e: React.MouseEvent) => void) | undefined
}) {
  const t = useT()
  return (
    <div className={`file-chip${onRemove ? '' : ' read-only'}${onOpen ? ' opens' : ''}`} data-tip={name} onClick={onOpen}>
      <FileDoc className="fc-ic" />
      <span className="fc-body">
        <span className="fc-name">{name}</span>
        {size != null && <span className="fc-size">{formatBytes(size)}</span>}
      </span>
      {onRemove && (
        <button
          type="button"
          className="fc-rm"
          aria-label={t('chrome.chip.remove', { name })}
          data-tip={t('common.remove')}
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
          }}
        >
          ×
        </button>
      )}
    </div>
  )
}
