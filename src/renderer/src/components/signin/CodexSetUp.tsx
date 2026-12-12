// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { EngineAuth } from '@shared/protocol'
import { useT } from '../../i18n'
import { useStore } from '../../store'
import { canDownload, downloadLine } from '../engines/engine-copy'
import { CloseButton, SheetFrame } from './SheetFrame'
import { Button } from '../controls'

export function needsSetUp(auth: EngineAuth): boolean {
  return (auth.state === 'missing' || auth.state === 'unsupported') && canDownload(auth)
}

export function CodexSetUp({ auth }: { auth: EngineAuth }) {
  const download = useStore((s) => s.downloadEngine)
  const closeSheet = useStore((s) => s.closeSignIn)
  const d = auth.download
  const running = d?.received !== undefined || d?.installing === true
  const t = useT()
  const close = (): void => {
    void window.api.cancelEngineDownload('codex')
    closeSheet()
  }
  return (
    <SheetFrame title={t('settings.signIn.codex.setUpTitle')} onClose={close}>
      <div className="si-body">
        <p>{t('settings.signIn.codex.setUpLead')}</p>
        {d && (
          <div className="si-dl">
            Codex {d.version}
            <span data-tip={d.errorDetail}>{downloadLine(d)}</span>
          </div>
        )}
      </div>
      <div className="sheet-actions">
        <Button variant="primary" disabled={running} onClick={() => void download()}>
          {d?.error && !running ? t('settings.tryAgain') : t('settings.codex.download.button')}
        </Button>
        <CloseButton label={t('common.close')} onClick={close} />
      </div>
    </SheetFrame>
  )
}
