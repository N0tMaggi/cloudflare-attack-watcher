import { Notification, app } from "electron";
import path from "path";
import { getConfig } from "./config-store";
import type { Rule } from "@shared/rule-types";
import type { SecurityEvent } from "@maggidev/cloudflare-notifier";

function getSoundPath(sound: string): string {
  const base = app.isPackaged
    ? path.join(process.resourcesPath, "resources", "sounds")
    : path.join(app.getAppPath(), "resources", "sounds");
  return path.join(base, `${sound}.wav`);
}

function isInDnd(): boolean {
  const { alerts } = getConfig();
  if (!alerts.dnd) return false;
  const now = new Date();
  const [sh, sm] = alerts.dnd.start.split(":").map(Number);
  const [eh, em] = alerts.dnd.end.split(":").map(Number);
  const mins = now.getHours() * 60 + now.getMinutes();
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;
  if (startMins < endMins) return mins >= startMins && mins < endMins;
  return mins >= startMins || mins < endMins;
}

export function fire(event: SecurityEvent, rule: Rule): void {
  const { alerts } = getConfig();
  if (!alerts.enabled || isInDnd()) return;

  if (rule.actions.toast) {
    const body = `${event.action?.toUpperCase() ?? "EVENT"} — ${event.clientIp} (${event.country}) ${event.ruleMessage ? `· ${event.ruleMessage}` : ""}`.trim();
    const n = new Notification({
      title: `⚡ ${rule.name}`,
      body: body.slice(0, 200),
      silent: !rule.actions.sound,
      urgency: rule.severity === "high" ? "critical" : "normal",
    });
    n.show();
  }

  if (rule.actions.sound) {
    const soundFile = getSoundPath(rule.actions.sound);
    playSound(soundFile);
  }
}

function playSound(filePath: string): void {
  try {
    const { exec } = require("child_process");
    const escaped = filePath.replace(/'/g, "\\'");
    exec(
      `powershell -NoProfile -NonInteractive -Command "(New-Object Media.SoundPlayer '${escaped}').PlaySync()"`,
      { windowsHide: true }
    );
  } catch {
    // non-fatal
  }
}
