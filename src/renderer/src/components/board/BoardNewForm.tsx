// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useLayoutEffect, useState } from 'react'
import type { Board } from '@shared/protocol'
import { useBoardHost } from './board-host'
import { useT } from '../../i18n'
import { Button, Field, Segmented } from '../controls'
import { RailMenu, type MenuPos } from '../sidebar/RailMenu'

export function BoardNewForm({ board, anchor }: { board: Board; anchor: React.RefObject<HTMLElement | null> }) {
  const t = useT()
  const [pos, setPos] = useState<MenuPos | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [typeId, setTypeId] = useState(board.types[0]?.id ?? '')
  const host = useBoardHost()
  const close = (): void => host.store.getState().setBoardNewOpen(false)
  useLayoutEffect(() => {
    const r = anchor.current!.getBoundingClientRect()
    setPos({ x: r.right, y: r.bottom })
  }, [anchor])
  if (!pos) return null
  const add = async (): Promise<void> => {
    const added = await host.store.getState().actOnBoard({ op: 'create', title, typeId, description })
    if (added) close()
  }
  return (
    <RailMenu pos={pos} beside onClose={close} alsoInside={[anchor]} className="bd-form">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void add()
        }}
      >
        <div className="h">{t('board.new.title')}</div>
        <Field autoFocus aria-label={t('board.new.titleField')} placeholder={t('board.new.titleField')} value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea className="field" aria-label={t('board.new.description')} placeholder={t('board.new.description')} value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="row">
          <Segmented ariaLabel={t('board.new.type')} value={typeId} onChange={setTypeId} options={board.types.map((type) => ({ value: type.id, label: type.name }))} />
          <span className="gap" />
          <Button variant="primary" submit>
            {t('board.new.add')}
          </Button>
        </div>
      </form>
    </RailMenu>
  )
}
