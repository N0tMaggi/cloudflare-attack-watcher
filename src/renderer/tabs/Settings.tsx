import React from "react";
import { Eye, EyeOff, CheckCircle, Key, Globe, Bell, Paintbrush, Database, Info, Play, Square, Loader } from "lucide-react";
import { useStore } from "../state/store";
import { useShallow } from "zustand/shallow";
import { invoke } from "../lib/api";
import { cn } from "../lib/cn";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-bg-700 overflow-hidden">
      <div className="border-b border-border px-5 py-3 bg-bg-800/50">
        <h2 className="text-xs font-medium text-white/50 uppercase tracking-widest">{title}</h2>
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </div>
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label className="block text-sm text-white/70 mb-1.5">{label}</label>
      {children}
      {hint && <p className="text-xs text-white/30 mt-1">{hint}</p>}
    </div>
  );
}

export function Settings() {
  const { config, setConfig, hasToken, setHasToken, status } = useStore(useShallow((s) => ({
    config: s.config,
    setConfig: s.setConfig,
    hasToken: s.hasToken,
    setHasToken: s.setHasToken,
    status: s.status,
  })));

  const [token, setToken] = React.useState("");
  const [showToken, setShowToken] = React.useState(false);
  const [tokenSaved, setTokenSaved] = React.useState(false);
  const [tokenSaving, setTokenSaving] = React.useState(false);
  const [zoneInput, setZoneInput] = React.useState("");
  const [version, setVersion] = React.useState<{ app: string; package: string; electron: string; node: string } | null>(null);

  React.useEffect(() => {
    invoke("app.version").then(setVersion);
  }, []);

  if (!config) return null;

  async function saveToken() {
    if (!token.trim()) return;
    setTokenSaving(true);
    await invoke("credentials.setToken", token.trim());
    setHasToken(true);
    setTokenSaved(true);
    setToken("");
    setTokenSaving(false);
    setTimeout(() => setTokenSaved(false), 2000);
  }

  async function clearToken() {
    await invoke("credentials.clear");
    setHasToken(false);
  }

  async function updateZones(zones: string[]) {
    const updated = await invoke("config.set", { zoneIds: zones });
    setConfig(updated);
  }

  async function addZone() {
    const z = zoneInput.trim();
    if (!z || config.zoneIds.includes(z)) return;
    await updateZones([...config.zoneIds, z]);
    setZoneInput("");
  }

  async function removeZone(zone: string) {
    await updateZones(config.zoneIds.filter((z) => z !== zone));
  }

  async function patchUi(patch: Partial<typeof config.ui>) {
    const updated = await invoke("config.set", { ui: { ...config.ui, ...patch } });
    setConfig(updated);
  }

  async function patchAlerts(patch: Partial<typeof config.alerts>) {
    const updated = await invoke("config.set", { alerts: { ...config.alerts, ...patch } });
    setConfig(updated);
  }

  async function clearHistory() {
    useStore.getState().clearEvents();
  }

  async function toggleWatcher() {
    if (status.running) await invoke("watcher.stop");
    else await invoke("watcher.start");
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-5">
      <h1 className="text-lg font-semibold text-white">Settings</h1>

      <Section title="Cloudflare">
        <Field
          label="API Token"
          hint="Requires Zone.Analytics:Read permission. Stored securely in Windows Credential Manager."
        >
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type={showToken ? "text" : "password"}
                value={token}
                onChange={(e) => setToken(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && saveToken()}
                placeholder={hasToken ? "••••••••••••• (saved)" : "Paste your API token…"}
                className="w-full rounded-lg border border-border bg-bg-900 px-3 py-2 pr-10 text-sm text-white placeholder-white/20 focus:border-accent/50 focus:outline-none font-mono"
              />
              <button
                onClick={() => setShowToken((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/30 hover:text-white transition-colors"
              >
                {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <button
              onClick={saveToken}
              disabled={tokenSaving || !token.trim()}
              className={cn(
                "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all",
                tokenSaved
                  ? "bg-green-500/20 text-green-400 border border-green-500/30"
                  : "bg-accent text-white hover:bg-accent-hover disabled:opacity-40"
              )}
            >
              {tokenSaving ? <Loader className="h-4 w-4 animate-spin" /> : tokenSaved ? <CheckCircle className="h-4 w-4" /> : <Key className="h-4 w-4" />}
              {tokenSaved ? "Saved!" : "Save"}
            </button>
            {hasToken && (
              <button onClick={clearToken} className="rounded-lg border border-border px-3 py-2 text-xs text-red-400/60 hover:text-red-400 transition-colors">
                Clear
              </button>
            )}
          </div>
          {hasToken && !token && (
            <p className="text-xs text-green-400/70 mt-1.5 flex items-center gap-1">
              <CheckCircle className="h-3 w-3" /> Token stored in Windows Credential Manager
            </p>
          )}
        </Field>

        <Field label="Zone IDs" hint="Add one or more Cloudflare zone IDs to monitor.">
          <div className="flex gap-2 mb-2">
            <input
              value={zoneInput}
              onChange={(e) => setZoneInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addZone()}
              placeholder="e.g. a1b2c3d4e5f6..."
              className="flex-1 rounded-lg border border-border bg-bg-900 px-3 py-2 text-sm text-white placeholder-white/20 focus:border-accent/50 focus:outline-none font-mono"
            />
            <button
              onClick={addZone}
              className="rounded-lg bg-accent/20 border border-accent/30 px-3 py-2 text-sm text-accent hover:bg-accent/30 transition-colors"
            >
              Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {config.zoneIds.map((z) => (
              <div key={z} className="flex items-center gap-1.5 rounded-full border border-border bg-bg-900 px-3 py-1 text-xs font-mono text-white/60">
                <Globe className="h-3 w-3" />
                {z.slice(0, 12)}…
                <button onClick={() => removeZone(z)} className="text-white/30 hover:text-red-400 transition-colors ml-1">×</button>
              </div>
            ))}
            {config.zoneIds.length === 0 && <span className="text-xs text-white/20 italic">No zones added</span>}
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label={`Poll interval: ${config.pollInterval}s`}>
            <input
              type="range" min={30} max={300} step={10}
              value={config.pollInterval}
              onChange={async (e) => {
                const updated = await invoke("config.set", { pollInterval: parseInt(e.target.value) });
                setConfig(updated);
              }}
              className="w-full accent-orange-500"
            />
          </Field>
          <Field label={`Lookback: ${config.lookbackMinutes} min`}>
            <input
              type="range" min={1} max={60} step={1}
              value={config.lookbackMinutes}
              onChange={async (e) => {
                const updated = await invoke("config.set", { lookbackMinutes: parseInt(e.target.value) });
                setConfig(updated);
              }}
              className="w-full accent-orange-500"
            />
          </Field>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div>
            <p className="text-sm text-white/70">Watcher</p>
            <p className="text-xs text-white/30">{status.running ? "Currently polling all zones" : "Not running"}</p>
          </div>
          <button
            onClick={toggleWatcher}
            disabled={!hasToken || config.zoneIds.length === 0}
            className={cn(
              "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all disabled:opacity-40",
              status.running
                ? "border border-red-400/30 bg-red-400/10 text-red-400 hover:bg-red-400/20"
                : "border border-accent/30 bg-accent/10 text-accent hover:bg-accent/20"
            )}
          >
            {status.running ? <><Square className="h-3.5 w-3.5" /> Stop</> : <><Play className="h-3.5 w-3.5" /> Start</>}
          </button>
        </div>
      </Section>

      <Section title="Alerts">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm text-white/70">Enable alerts</span>
          <input type="checkbox" checked={config.alerts.enabled} onChange={(e) => patchAlerts({ enabled: e.target.checked })} className="accent-orange-500 h-4 w-4" />
        </label>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Default sound">
            <select
              value={config.alerts.defaultSound}
              onChange={(e) => patchAlerts({ defaultSound: e.target.value })}
              className="w-full rounded-lg border border-border bg-bg-900 px-3 py-2 text-sm text-white focus:outline-none focus:border-accent/50"
            >
              <option value="chime">Chime</option>
              <option value="alert">Alert</option>
              <option value="alarm">Alarm</option>
            </select>
          </Field>
        </div>

        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm text-white/70">Auto-start on launch</span>
          <input type="checkbox" checked={config.ui.autoStart} onChange={(e) => patchUi({ autoStart: e.target.checked })} className="accent-orange-500 h-4 w-4" />
        </label>
      </Section>

      <Section title="Appearance">
        <div className="grid grid-cols-3 gap-3">
          {(["dark", "light", "system"] as const).map((t) => (
            <button
              key={t}
              onClick={() => patchUi({ theme: t })}
              className={cn(
                "rounded-lg border py-2 text-sm capitalize transition-colors",
                config.ui.theme === t
                  ? "border-accent/50 bg-accent/10 text-accent"
                  : "border-border text-white/40 hover:text-white"
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm text-white/70">Reduce motion</span>
          <input type="checkbox" checked={config.ui.reduceMotion} onChange={(e) => patchUi({ reduceMotion: e.target.checked })} className="accent-orange-500 h-4 w-4" />
        </label>

        <Field label="Density">
          <div className="flex gap-3">
            {(["comfy", "compact"] as const).map((d) => (
              <button
                key={d}
                onClick={() => patchUi({ density: d })}
                className={cn(
                  "flex-1 rounded-lg border py-2 text-sm capitalize transition-colors",
                  config.ui.density === d
                    ? "border-accent/50 bg-accent/10 text-accent"
                    : "border-border text-white/40 hover:text-white"
                )}
              >
                {d}
              </button>
            ))}
          </div>
        </Field>
      </Section>

      <Section title="Data">
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => invoke("app.openLogsFolder")}
            className="rounded-lg border border-border px-4 py-2 text-sm text-white/60 hover:text-white transition-colors"
          >
            Open Logs Folder
          </button>
          <button
            onClick={clearHistory}
            className="rounded-lg border border-red-400/20 px-4 py-2 text-sm text-red-400/60 hover:text-red-400 transition-colors"
          >
            Clear Event History
          </button>
        </div>
      </Section>

      {version && (
        <Section title="About">
          <div className="space-y-1 text-xs text-white/40 font-mono">
            <div>App version: <span className="text-white/70">{version.app}</span></div>
            <div>@maggidev/cloudflare-notifier: <span className="text-white/70">{version.package}</span></div>
            <div>Electron: <span className="text-white/70">{version.electron}</span></div>
            <div>Node.js: <span className="text-white/70">{version.node}</span></div>
          </div>
        </Section>
      )}
    </div>
  );
}
