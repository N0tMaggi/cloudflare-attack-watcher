import { ipcMain, app } from "electron";
import { getConfig, patchConfig } from "./config-store";
import * as credentials from "./credentials";
import { startWatcher, stopWatcher, getStatus } from "./watcher-manager";
import { getRecent, exportJsonl, openLogsFolder } from "./event-log";
import type { AppConfig } from "@shared/config-schema";
import type { Rule } from "@shared/rule-types";
import type { ExportRange } from "@shared/ipc-types";

export function registerIpc(): void {
  ipcMain.handle("config.get", () => getConfig());

  ipcMain.handle("config.set", (_e, patch: Partial<AppConfig>) => patchConfig(patch));

  ipcMain.handle("credentials.setToken", async (_e, token: string) => {
    await credentials.setToken(token);
    return { ok: true as const };
  });

  ipcMain.handle("credentials.hasToken", () => credentials.hasToken());

  ipcMain.handle("credentials.clear", async () => {
    await credentials.clearToken();
    return { ok: true as const };
  });

  ipcMain.handle("watcher.start", async () => {
    await startWatcher();
    return { ok: true as const };
  });

  ipcMain.handle("watcher.stop", async () => {
    await stopWatcher();
    return { ok: true as const };
  });

  ipcMain.handle("watcher.status", () => getStatus());

  ipcMain.handle("rules.list", () => getConfig().rules);

  ipcMain.handle("rules.upsert", (_e, rule: Rule) => {
    const config = getConfig();
    const idx = config.rules.findIndex((r) => r.id === rule.id);
    const updated = idx >= 0
      ? config.rules.map((r, i) => (i === idx ? rule : r))
      : [...config.rules, rule];
    patchConfig({ rules: updated });
    return updated;
  });

  ipcMain.handle("rules.delete", (_e, id: string) => {
    const config = getConfig();
    const updated = config.rules.filter((r) => r.id !== id);
    patchConfig({ rules: updated });
    return updated;
  });

  ipcMain.handle("events.recent", (_e, limit?: number) => getRecent(limit));

  ipcMain.handle("events.exportJsonl", (_e, range: ExportRange) =>
    exportJsonl(range.from, range.to)
  );

  ipcMain.handle("app.openLogsFolder", () => openLogsFolder());

  ipcMain.handle("app.version", () => ({
    app: app.getVersion(),
    package: "0.1.9",
    electron: process.versions.electron,
    node: process.versions.node,
  }));
}
