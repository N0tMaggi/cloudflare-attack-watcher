import { app } from "electron";
import fs from "fs";
import path from "path";
import { AppConfigSchema, DEFAULT_CONFIG, type AppConfig } from "@shared/config-schema";
import { DEFAULT_RULES } from "@shared/rule-types";

let configPath: string;
let _config: AppConfig;

function getConfigPath(): string {
  if (!configPath) {
    configPath = path.join(app.getPath("userData"), "config.json");
  }
  return configPath;
}

export function loadConfig(): AppConfig {
  const p = getConfigPath();

  if (!fs.existsSync(p)) {
    _config = { ...DEFAULT_CONFIG, rules: DEFAULT_RULES };
    saveConfig(_config);
    return _config;
  }

  try {
    const raw = JSON.parse(fs.readFileSync(p, "utf-8"));
    const parsed = AppConfigSchema.parse(raw) as AppConfig;
    if (!Array.isArray(parsed.rules) || parsed.rules.length === 0) {
      parsed.rules = DEFAULT_RULES;
    }
    _config = parsed;
    return _config;
  } catch {
    const backup = p.replace(".json", `.backup-${Date.now()}.json`);
    fs.renameSync(p, backup);
    _config = { ...DEFAULT_CONFIG, rules: DEFAULT_RULES };
    saveConfig(_config);
    return _config;
  }
}

export function getConfig(): AppConfig {
  if (!_config) return loadConfig();
  return _config;
}

export function saveConfig(config: AppConfig): void {
  const p = getConfigPath();
  const dir = path.dirname(p);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const tmp = p + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(config, null, 2), "utf-8");
  fs.renameSync(tmp, p);
  _config = config;
}

export function patchConfig(patch: Partial<AppConfig>): AppConfig {
  const current = getConfig();
  const next: AppConfig = { ...current, ...patch };
  if (patch.ui) next.ui = { ...current.ui, ...patch.ui };
  if (patch.alerts) next.alerts = { ...current.alerts, ...patch.alerts };
  saveConfig(next);
  return next;
}

export function getUserDataPath(): string {
  return app.getPath("userData");
}
