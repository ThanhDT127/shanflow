// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { useStore } from "../../store";
import { restartVersion } from '../../store/slices/updates'
import { useT } from '../../i18n'

export function UpdateLink() {
  const version = useStore((s) => (s.view === "firstrun" ? undefined : restartVersion(s.updateState)));
  const restart = useStore((s) => s.restartToUpdate);
  const restarting = useStore((s) => s.updateRestarting);
  const t = useT();
  if (!version) return null;
  return (
    <button
      type="button"
      id="tbRestart"
      className={`tb-btn tb-update${restarting ? " busy" : ""}`}
      aria-disabled={restarting}
      onClick={() => void (restarting || restart())}
      data-tip={t('chrome.update.ready', { version })}
    >
      {restarting ? (
        <span className="ru-spin" aria-hidden="true" />
      ) : (
        <svg className="ru-ic" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M12 8v6M9.5 11.5 12 14l2.5-2.5" />
        </svg>
      )}
      {restarting ? t('chrome.update.restarting') : t('chrome.update.restart')}
    </button>
  );
}
