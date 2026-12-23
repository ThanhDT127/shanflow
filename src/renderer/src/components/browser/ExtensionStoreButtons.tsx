// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect } from 'react'
import type { ExtensionStore } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { Button } from '../controls'

const STORES = [
  { store: 'chrome', label: 'common.extStore.chrome', tip: 'common.extStore.chromeTip' },
  { store: 'edge', label: 'common.extStore.edge', tip: 'common.extStore.edgeTip' }
] as const satisfies readonly { store: ExtensionStore; label: string; tip: string }[]

export function ExtensionStoreButtons({ only, onOpen }: { only?: ExtensionStore[]; onOpen?: (store: ExtensionStore) => void }) {
  const t = useT()
  const listed = useStore((s) => s.chromeExtension?.stores)
  const hydrate = useStore((s) => s.hydrateChromeExtension)
  useEffect(() => {
    if (!listed) void hydrate()
  }, [listed, hydrate])
  const open = (store: ExtensionStore): void => {
    void window.api.chromeExtensionOpenStore(store)
    onOpen?.(store)
  }
  return (
    <span className="ext-stores">
      {STORES.filter(({ store }) => (only ?? listed)?.includes(store)).map(({ store, label, tip }) => (
        <Button key={store} tip={t(tip)} onClick={() => open(store)}>
          {t(label)}
          <svg className="ext-stores-out" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 17 17 7M8 7h9v9" />
          </svg>
        </Button>
      ))}
    </span>
  )
}
