import { BrowserWindow } from "electron";
import { CloudFlareWatcher } from "@maggidev/cloudflare-notifier";
import type { SecurityEvent } from "@maggidev/cloudflare-notifier";
import { getToken } from "./credentials";
import { getConfig } from "./config-store";
import { evaluate } from "./rules-engine";
import { appendEvent } from "./event-log";
import { fire } from "./notifier";
import type { WatcherStatus, NewEventPayload } from "@shared/ipc-types";
import crypto from "crypto";

let watcher: CloudFlareWatcher | null = null;
let status: WatcherStatus = {
  running: false,
  lastPollAt: null,
  errorCount: 0,
  zoneCount: 0,
  backoffMs: 0,
};
let backoffTimer: NodeJS.Timeout | null = null;
let backoffMs = 1000;

const recentRayIds = new Map<string, number>();
const DEDUPE_WINDOW_MS = 2000;

function dedupeKey(event: SecurityEvent): string {
  if (event.rayId) return `ray:${event.rayId}`;
  return `${event.zoneId}|${event.occurredAt?.getTime() ?? 0}|${event.clientIp}|${event.ruleId}`;
}

function isDuplicate(event: SecurityEvent): boolean {
  const key = dedupeKey(event);
  const now = Date.now();
  for (const [k, t] of recentRayIds) {
    if (now - t > DEDUPE_WINDOW_MS) recentRayIds.delete(k);
  }
  if (recentRayIds.has(key)) return true;
  recentRayIds.set(key, now);
  return false;
}

function broadcastStatus(): void {
  BrowserWindow.getAllWindows().forEach((w) => {
    if (!w.isDestroyed()) w.webContents.send("watcher:status", status);
  });
}

function broadcastEvent(payload: NewEventPayload): void {
  BrowserWindow.getAllWindows().forEach((w) => {
    if (!w.isDestroyed()) w.webContents.send("event:new", payload);
  });
}

function broadcastError(message: string): void {
  BrowserWindow.getAllWindows().forEach((w) => {
    if (!w.isDestroyed()) w.webContents.send("event:error", { message, at: Date.now() });
  });
}

export async function startWatcher(): Promise<void> {
  if (watcher) await stopWatcher();

  const token = await getToken();
  if (!token) throw new Error("No API token configured");

  const config = getConfig();
  if (!config.zoneIds.length) throw new Error("No zone IDs configured");

  watcher = new CloudFlareWatcher({
    apiToken: token,
    zoneIds: config.zoneIds,
    pollInterval: config.pollInterval,
    lookbackMinutes: config.lookbackMinutes,
  });

  watcher.onEvent((event: SecurityEvent) => {
    if (isDuplicate(event)) return;

    const matchedRules = evaluate(event, getConfig().rules);
    const payload: NewEventPayload = {
      event,
      matchedRules: matchedRules.map((r) => r.id),
      id: crypto.randomUUID(),
    };

    appendEvent(payload);
    broadcastEvent(payload);

    for (const rule of matchedRules) {
      fire(event, rule);
    }

    status = { ...status, lastPollAt: Date.now() };
    broadcastStatus();
  });

  watcher.onError((err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    status = { ...status, errorCount: status.errorCount + 1, backoffMs };
    broadcastStatus();
    broadcastError(msg);

    if (backoffTimer) clearTimeout(backoffTimer);
    backoffTimer = setTimeout(async () => {
      if (status.running) {
        backoffMs = Math.min(backoffMs * 2, 60000);
        await startWatcher().catch(() => {});
      }
    }, backoffMs);
  });

  status = {
    running: true,
    lastPollAt: null,
    errorCount: 0,
    zoneCount: config.zoneIds.length,
    backoffMs: 0,
  };
  backoffMs = 1000;
  broadcastStatus();

  watcher.start().catch((err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    broadcastError(msg);
  });
}

export async function stopWatcher(): Promise<void> {
  if (backoffTimer) {
    clearTimeout(backoffTimer);
    backoffTimer = null;
  }
  if (watcher) {
    watcher.stop();
    watcher = null;
  }
  status = { ...status, running: false, backoffMs: 0 };
  broadcastStatus();
}

export function getStatus(): WatcherStatus {
  return status;
}
