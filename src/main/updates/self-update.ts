// Copyright (c) 2026 Mai Hữu Lợi. Licensed under PolyForm Strict 1.0.0.
import type { AvailableUpdate, ReleaseChannel, UpdateState } from "@shared/protocol";
import { logger } from "../platform/logger";
import type { UsageCounter } from "../ports/usage-counter";

const log = logger("updates");

export interface Updater {
  download(): Promise<unknown>;
  onProgress(listener: (percent: number) => void): void;
  onReady(listener: (version: string) => void): void;
  onError(listener: (err: unknown, unsupported: boolean) => void): void;
  install(): boolean;
}

export type FoundBy = "auto" | "menu";

export interface SkippedVersion {
  get(): string | null;
  set(version: string): void;
}

export interface SelfUpdatePorts {
  skipped: SkippedVersion;
  usage: Pick<UsageCounter, "count">;
}

export const updatesItself = (
  platform: NodeJS.Platform,
  channel: ReleaseChannel,
): boolean =>
  (platform === "darwin" || platform === "win32") && channel !== "dev";

export class SelfUpdate {
  private now: UpdateState | null = null;
  private unsupported: boolean;
  private restartAsked = false;
  private installing = false;

  public constructor(
    private readonly updater: Updater | null,
    private readonly running: string,
    private readonly emit: (state: UpdateState | null) => void,
    private readonly ports: SelfUpdatePorts,
  ) {
    this.unsupported = updater === null;
    updater?.onProgress((p) => this.progressed(Math.floor(p)));
    updater?.onReady((version) => this.readied(version));
    updater?.onError((err, unsupported) => this.failed(err, unsupported));
  }

  public found(update: AvailableUpdate, by: FoundBy): void {
    if (by === "auto" && this.ports.skipped.get() === update.version) return;
    if (this.now?.version !== update.version) return this.fresh(update, by);
    if (by === "auto" && this.now.kind === "failed") this.download();
  }

  public skip(): void {
    if (this.now?.kind !== "available") return;
    log.info(`skipping ${this.now.version}`);
    this.ports.skipped.set(this.now.version);
    this.now = null;
    this.emit(null);
  }

  public start(): void {
    if (!this.now || this.unsupported) return;
    if (this.now.kind === "available") this.ports.usage.count("update.started", { trigger: this.now.auto ? "auto" : "manual" });
    if (this.now.kind === "available" || this.now.kind === "failed") this.download();
  }

  public state(): UpdateState | null {
    return this.now;
  }

  public restart(quit: () => void): void {
    if (this.now?.kind !== "ready") return;
    this.restartAsked = true;
    quit();
  }

  public get restarting(): boolean {
    return this.restartAsked;
  }

  public quitDismissed(): void {
    this.restartAsked = false;
  }

  public installOnQuit(): boolean {
    if (!this.restartAsked || this.installing || !this.updater) return false;
    this.installing = true;
    log.info(`restarting into ${this.now?.version}`);
    return this.updater.install();
  }

  private fresh(update: AvailableUpdate, by: FoundBy): void {
    log.info(`a newer version is out: ${update.version}`);
    this.restartAsked = false;
    this.set({ ...update, running: this.running, auto: by === "auto", kind: "available", selfUpdates: !this.unsupported });
  }

  private download(): void {
    this.restartAsked = false;
    this.set({ ...this.base(), kind: "downloading" });
    void this.updater!.download().catch(() => undefined);
  }

  private progressed(percent: number): void {
    if (this.now?.kind === "downloading" && this.now.percent !== percent) this.set({ ...this.now, percent });
  }

  private readied(version: string): void {
    if (!this.now) return;
    log.info(`version ${version} is downloaded`);
    this.set({ ...this.base(), version, kind: "ready" });
  }

  private failed(err: unknown, unsupported: boolean): void {
    if (!this.now || this.now.kind === "ready") return;
    if (unsupported) {
      log.info("this build can't install updates; the update form offers the download page", err);
      this.unsupported = true;
      return this.set({ ...this.base(), kind: "available", selfUpdates: false });
    }
    log.info("the update could not be downloaded; the next check tries again", err);
    this.set({ ...this.base(), kind: "failed" });
  }

  private base(): Pick<UpdateState, "version" | "url" | "running" | "auto"> {
    const { version, url, running, auto } = this.now!;
    return { version, url, running, auto };
  }

  private set(state: UpdateState): void {
    this.now = state;
    this.emit(state);
  }
}
