// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useEffect, useRef, useState } from 'react'
import { useStore } from '../../store'
import { Close } from '../icons'
import { trace } from '../lib/trace'
import { isComposing } from '../lib/keyboard'
import { useModalFocus } from '../lib/overlay/useModalFocus'
import { ENTER, ESC, ownKeyTip } from '../lib/keyHint'
import { SmartRunMark } from './SmartRunsGroup'
import { useT } from '../../i18n'
import { Button } from '../controls'

const log = trace('smartrun')

export function NewSmartRunForm(): React.JSX.Element | null {
  const projectId = useStore((s) => s.newSmartRunFor)
  if (!projectId) return null
  return <FormBody key={projectId} projectId={projectId} />
}

function FormBody({ projectId }: { projectId: string }): React.JSX.Element {
  const t = useT()
  const openNewSmartRun = useStore((s) => s.openNewSmartRun)
  const createSmartRun = useStore((s) => s.createSmartRun)
  const openSmartRun = useStore((s) => s.openSmartRun)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const dirty = !!(name.trim() || description.trim())

  const close = (): void => openNewSmartRun(null)
  const analyze = async (): Promise<void> => {
    if (busy || !dirty) return
    setBusy(true)
    log('newrun.analyze', { projectId })
    const runId = await createSmartRun(projectId, name, description)
    openNewSmartRun(null)
    if (runId) openSmartRun(runId)
  }

  const sheetRef = useRef<HTMLElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  useModalFocus(sheetRef)
  useEffect(() => {
    function onKey(e: KeyboardEvent): void {
      if (e.key !== 'Escape' || e.defaultPrevented || isComposing(e)) return
      e.preventDefault()
      if (dirty) cancelRef.current!.focus()
      else openNewSmartRun(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openNewSmartRun, dirty])

  return (
    <div
      className="srun-overlay newrun-scrim"
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <aside ref={sheetRef} className="newrun-over" role="dialog" aria-label={t('composer.run.new')}>
        <div className="newrun-head">
          <span className="nm">
            <SmartRunMark className="srun-spark" />
            <b>{t('composer.run.new')}</b>
          </span>
          <button className="x" data-tip={t('common.cancel')} {...ownKeyTip(ESC)} aria-label={t('common.cancel')} onClick={close}>
            <Close />
          </button>
        </div>
        <div className="newrun-body">
          <label className="nr-field">
            <span className="nr-lbl">{t('composer.run.form.name')}</span>
            <input
              autoFocus
              type="text"
              value={name}
              spellCheck={false}
              placeholder={t('composer.run.form.namePlaceholder')}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isComposing(e)) void analyze()
              }}
            />
          </label>

          <label className="nr-field">
            <span className="nr-lbl">{t('composer.run.form.what')}</span>
            <textarea
              value={description}
              spellCheck={false}
              placeholder={t('composer.run.form.whatPlaceholder')}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>

          <p className="nr-help">{t('composer.run.form.help')}</p>

          <div className="nr-foot">
            <Button ref={cancelRef} onClick={close}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" keys={ENTER} disabled={busy || !dirty} onClick={() => void analyze()}>
              {t('composer.run.form.analyze')}
            </Button>
          </div>
        </div>
      </aside>
    </div>
  )
}
