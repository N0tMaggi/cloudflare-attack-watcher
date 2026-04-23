# Cloudflare Attack Watcher

> A Windows desktop app for monitoring Cloudflare security events in real time.

[![CI](https://github.com/N0tMaggi/cloudflare-attack-watcher/actions/workflows/ci.yml/badge.svg)](https://github.com/N0tMaggi/cloudflare-attack-watcher/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-orange.svg)](LICENSE)
[![Electron](https://img.shields.io/badge/Electron-33-47848F?logo=electron)](https://electronjs.org)
[![Platform](https://img.shields.io/badge/platform-Windows-0078D4?logo=windows)](https://github.com/N0tMaggi/cloudflare-attack-watcher/releases)

Wraps [`@maggidev/cloudflare-notifier`](https://www.npmjs.com/package/@maggidev/cloudflare-notifier) in a polished monitoring dashboard. Watch live security events across multiple zones, define custom alert rules, and get Windows toast notifications the moment something hits your firewall.

---

## Screenshots

### Overview
Live stat cards, events-per-minute sparkline, and a feed of recent notable events across all your configured zones.

![Overview tab showing stat cards and sparkline chart](docs/assets/screenshot-overview.png)

### Alert Rules
Three default rules ship out of the box. Add your own using any event field with AND/OR conditions and three severity levels.

![Rules tab showing default alert rules](docs/assets/screenshot-rules.png)

### Rule Editor
Per-rule actions: Windows toast notification and an optional sound (Chime, Alert, or Alarm). Test any rule against the last 50 live events before saving.

![Rule editor modal with condition builder and sound picker](docs/assets/screenshot-rule-editor.png)

### Settings
Paste your API token once — it goes straight into Windows Credential Manager and never touches disk. Add zone IDs as tags and tune the poll interval and lookback window.

![Settings tab with API token vault, zone ID tags, and interval sliders](docs/assets/screenshot-settings.png)

---

## Features

- **Live log feed** — virtualized rendering keeps thousands of events smooth
- **Alert rules engine** — `eq / neq / contains / not_contains / in / regex / gt / lt` operators, AND + OR groups, low/medium/high severity
- **Windows toast + sound alerts** — per-rule actions fire immediately on match; three bundled WAV sounds (chime, alert, alarm)
- **Secure credentials** — API token stored in Windows Credential Manager via keytar; the renderer process never sees the token
- **Multi-zone** — monitor as many Cloudflare zones as you want from one window
- **Pause/resume feed** — freeze the live log for closer inspection without stopping the watcher
- **JSONL event log** — daily rotation, 14-day retention, one-click export
- **Dark-mode dashboard** — Framer Motion animations, Recharts sparkline, collapsible sidebar
- **Portable or installed** — single `.exe` runs anywhere; NSIS installer for a proper per-user install

---

## Download

Grab the latest release from the **[Releases page](https://github.com/N0tMaggi/cloudflare-attack-watcher/releases)**:

| File | Description |
|---|---|
| `Cloudflare Attack Watcher Setup x.y.z.exe` | NSIS installer — recommended, installs per-user |
| `Cloudflare Attack Watcher x.y.z.exe` | Portable — run directly, no install needed |

> **Windows SmartScreen:** the binary is unsigned, so Windows may warn you on first launch. Click **More info → Run anyway** to proceed.

---

## Setup

1. **Run** the installer or portable `.exe`.
2. Open **Settings → API Token**, paste a Cloudflare API token with `Zone.Analytics:Read` permission, and click **Save**.
3. Add your **Zone IDs** (find them on the Cloudflare dashboard under each zone's overview page).
4. Click **Start Watching** — or enable **Auto-start on launch** to have it begin automatically.

Events appear in **Live Logs** within the first poll cycle (default: 30 s). The three built-in alert rules immediately cover block actions, high-risk country traffic, and SQL injection attempts.

### Creating a Cloudflare API token

1. Go to [dash.cloudflare.com/profile/api-tokens](https://dash.cloudflare.com/profile/api-tokens)
2. **Create Token → Custom token**
3. Add permission: **Zone → Zone Analytics → Read**
4. Under **Zone Resources**, choose the zones you want to monitor
5. Create and copy the token into Settings

---

## Development

### Prerequisites

- Node.js ≥ 18 and npm ≥ 9
- Windows is required for `npm run package` (Electron native modules + NSIS)

### Getting started

```bash
git clone https://github.com/N0tMaggi/cloudflare-attack-watcher.git
cd cloudflare-attack-watcher
npm install
npm run dev
```

`npm run dev` launches the Electron app with Vite HMR — changes to renderer code reflect instantly.

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Dev mode with hot reload |
| `npm run build` | Compile all processes (main, preload, renderer) |
| `npm test` | Run Vitest unit tests |
| `npm run package` | Build + package → `release/*.exe` (Windows only) |

### Project structure

```
src/
├── main/            Electron main process
│   ├── index.ts           BrowserWindow, single-instance
│   ├── watcher-manager.ts CloudFlareWatcher lifecycle, dedup, backoff
│   ├── ipc.ts             Typed IPC router
│   ├── credentials.ts     keytar token vault
│   ├── config-store.ts    Atomic JSON config (Zod)
│   ├── notifier.ts        Toast + WAV sound
│   └── event-log.ts       Ring buffer + JSONL rotation
├── preload/
│   └── index.ts           contextBridge surface
├── shared/          Shared types used by both processes
│   ├── ipc-types.ts
│   ├── rule-types.ts
│   ├── config-schema.ts
│   └── rules-engine.ts    Pure evaluate() function
└── renderer/        React 18 UI
    ├── App.tsx
    ├── state/store.ts      Zustand
    ├── components/         TitleBar, Sidebar, EventRow, RuleEditor…
    └── tabs/               Overview, LiveLogs, Rules, Settings
```

---

## Releases

Every push to `main` runs the CI pipeline: tests on Ubuntu, then a full Windows build to verify the installer compiles cleanly.

To publish a new release, tag a commit and push:

```bash
git tag v1.2.3
git push --tags
```

The [release workflow](.github/workflows/release.yml) picks up the tag, builds the installer on a `windows-latest` runner, and publishes it as a GitHub Release with auto-generated notes. Both the NSIS installer and the portable `.exe` are attached as release assets.

---

## License

[MIT](LICENSE) © 2026 Maggi
