// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import { execFile } from "child_process";
import { resolve } from "path";
import { app, autoUpdater as squirrel } from "electron";
import { MacUpdater as ElectronMacUpdater } from "electron-updater";
import type { Updater } from "./self-update";
import { prepareUpdater } from "./updater-setup";

const READ_ONLY = /read-only volume/i;

export const teamSigned = (bundle: string): Promise<boolean> =>
  new Promise((done) =>
    execFile("/usr/bin/codesign", ["-dv", bundle], (err, _out, info) =>
      done(!err && /^TeamIdentifier=(?!not set)\S+/m.test(info)),
    ),
  );

export function electronMacUpdater(feedUrl: string): Updater {
  const updater = new ElectronMacUpdater();
  prepareUpdater(updater, feedUrl);
  const signed = teamSigned(resolve(app.getPath("exe"), "../../.."));
  let unsigned = false;
  let downloaded = "";
  updater.on("update-downloaded", (info) => (downloaded = info.version));
  return {
    download: async () => {
      if (await signed) return updater.checkForUpdates().then((r) => r?.downloadPromise);
      unsigned = true;
      updater.emit("error", new Error("this build has no Developer ID signature, so it can't install updates"));
      return undefined;
    },
    onProgress: (listener) => updater.on("download-progress", (p) => listener(p.percent)),
    onReady: (listener) =>
      squirrel.on("update-downloaded", () => listener(downloaded)),
    onReplacing: (listener) => updater.on("update-downloaded", () => listener()),
    onError: (listener) => updater.on("error", (err) => listener(err, unsigned || READ_ONLY.test(String(err)))),
    install: () => {
      updater.quitAndInstall();
      return true;
    },
  };
}
