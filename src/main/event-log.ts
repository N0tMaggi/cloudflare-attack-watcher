import { app } from "electron";
import fs from "fs";
import path from "path";
import type { NewEventPayload } from "@shared/ipc-types";

const RING_CAPACITY = 2000;
const MAX_DAYS = 14;

let ring: NewEventPayload[] = [];
let currentLogDate = "";
let currentLogStream: fs.WriteStream | null = null;

function getLogsDir(): string {
  return path.join(app.getPath("userData"), "logs");
}

function dateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function rotateIfNeeded(): void {
  const today = dateKey(new Date());
  if (today === currentLogDate && currentLogStream) return;

  currentLogStream?.end();
  currentLogDate = today;

  const dir = getLogsDir();
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const file = path.join(dir, `events-${today}.jsonl`);
  currentLogStream = fs.createWriteStream(file, { flags: "a", encoding: "utf-8" });

  pruneOldLogs(dir);
}

function pruneOldLogs(dir: string): void {
  try {
    const cutoff = Date.now() - MAX_DAYS * 24 * 60 * 60 * 1000;
    const files = fs.readdirSync(dir).filter((f) => f.startsWith("events-") && f.endsWith(".jsonl"));
    for (const f of files) {
      const dateStr = f.replace("events-", "").replace(".jsonl", "");
      if (new Date(dateStr).getTime() < cutoff) {
        fs.unlinkSync(path.join(dir, f));
      }
    }
  } catch {
    // non-fatal
  }
}

export function appendEvent(payload: NewEventPayload): void {
  ring.push(payload);
  if (ring.length > RING_CAPACITY) ring = ring.slice(-RING_CAPACITY);

  try {
    rotateIfNeeded();
    currentLogStream?.write(JSON.stringify(payload) + "\n");
  } catch {
    // non-fatal disk errors
  }
}

export function getRecent(limit = 200): NewEventPayload[] {
  const n = Math.min(limit, ring.length);
  return ring.slice(-n);
}

export function openLogsFolder(): void {
  const { shell } = require("electron");
  const dir = getLogsDir();
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  shell.openPath(dir);
}

export function exportJsonl(from: number, to: number): string {
  const dir = getLogsDir();
  const outPath = path.join(dir, `export-${Date.now()}.jsonl`);
  const filtered = ring.filter((p) => {
    const t = p.event.occurredAt ? new Date(p.event.occurredAt).getTime() : 0;
    return t >= from && t <= to;
  });
  fs.writeFileSync(outPath, filtered.map((p) => JSON.stringify(p)).join("\n"), "utf-8");
  return outPath;
}

export function clearRing(): void {
  ring = [];
}
