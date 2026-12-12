// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { app } from "electron";
import { NsisUpdater, type UpdateInfo } from "electron-updater";
import { logger } from "../platform/logger";
import type { Updater } from "./self-update";
import { prepareUpdater } from "./updater-setup";
import { NO_SIGNATURE, verifyUpdateSignature } from "./update-signature";

const log = logger("updates");

const PUBLISHER = "ShanFlow update key";

type SignedUpdateInfo = UpdateInfo & { shanflowSignature?: unknown };

export function electronWinUpdater(feedUrl: string, publicKey: string): Updater {
  const updater = new NsisUpdater();
  prepareUpdater(updater, feedUrl, { publisherName: [PUBLISHER] });
  updater.disableWebInstaller = true;
  let found: SignedUpdateInfo | null = null;
  let unsigned = false;
  updater.on("update-available", (info: SignedUpdateInfo) => (found = info));
  updater.verifyUpdateCodeSignature = async (_publishers, file) => {
    const refused = await verifyUpdateSignature({
      version: found?.version,
      signature: found?.shanflowSignature,
      file,
      publicKey,
    });
    log.info(refused ? `update refused: ${refused}` : `update ${found?.version} signature verified`);
    unsigned = refused === NO_SIGNATURE;
    return refused;
  };
  return {
    download: () => updater.checkForUpdates().then((r) => r?.downloadPromise),
    onProgress: (listener) => updater.on("download-progress", (p) => listener(p.percent)),
    onReady: (listener) =>
      updater.on("update-downloaded", (info) => listener(info.version)),
    onError: (listener) => updater.on("error", (err) => listener(err, unsigned)),
    install: () => {
      updater.autoInstallOnAppQuit = false;
      app.once("quit", () => updater.install(true, true));
      return false;
    },
  };
}
