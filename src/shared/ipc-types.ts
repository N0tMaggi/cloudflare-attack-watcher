import type { SecurityEvent } from "@maggidev/cloudflare-notifier";
import type { AppConfig } from "./config-schema";
import type { Rule } from "./rule-types";

export interface WatcherStatus {
  running: boolean;
  lastPollAt: number | null;
  errorCount: number;
  zoneCount: number;
  backoffMs: number;
}

export interface NewEventPayload {
  event: SecurityEvent;
  matchedRules: string[];
  id: string;
}

export interface ErrorPayload {
  message: string;
  at: number;
}

export interface AppVersion {
  app: string;
  package: string;
  electron: string;
  node: string;
}

export interface ExportRange {
  from: number;
  to: number;
}

export interface IpcMainHandlers {
  "config.get": () => Promise<AppConfig>;
  "config.set": (patch: Partial<AppConfig>) => Promise<AppConfig>;
  "credentials.setToken": (token: string) => Promise<{ ok: true }>;
  "credentials.hasToken": () => Promise<boolean>;
  "credentials.clear": () => Promise<{ ok: true }>;
  "watcher.start": () => Promise<{ ok: true }>;
  "watcher.stop": () => Promise<{ ok: true }>;
  "watcher.status": () => Promise<WatcherStatus>;
  "rules.list": () => Promise<Rule[]>;
  "rules.upsert": (rule: Rule) => Promise<Rule[]>;
  "rules.delete": (id: string) => Promise<Rule[]>;
  "events.recent": (limit?: number) => Promise<NewEventPayload[]>;
  "events.exportJsonl": (range: ExportRange) => Promise<string>;
  "app.openLogsFolder": () => Promise<void>;
  "app.version": () => Promise<AppVersion>;
}

export type IpcEventName = "event:new" | "event:error" | "watcher:status";

export interface IpcEventPayloads {
  "event:new": NewEventPayload;
  "event:error": ErrorPayload;
  "watcher:status": WatcherStatus;
}

export interface ElectronAPI {
  invoke<K extends keyof IpcMainHandlers>(
    channel: K,
    ...args: Parameters<IpcMainHandlers[K]>
  ): ReturnType<IpcMainHandlers[K]>;
  on<K extends IpcEventName>(channel: K, listener: (payload: IpcEventPayloads[K]) => void): () => void;
}

declare global {
  interface Window {
    api: ElectronAPI;
  }
}
