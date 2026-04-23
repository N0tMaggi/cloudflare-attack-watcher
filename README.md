# Cloudflare Attack Watcher

A Windows desktop monitoring app for Cloudflare security events, built with Electron + React + TypeScript.

## Features

- **Live log feed** — virtualized, animated event stream with expand-to-raw-JSON
- **Overview dashboard** — 24h stat cards with count-up animations, events/min sparkline
- **Rules engine** — define AND/OR conditions on any event field, set severity + alert actions per rule
- **Native Windows toasts** — fired when events match your rules
- **Alert sounds** — chime / alert / alarm per rule, with DND window support
- **Secure credentials** — API token stored in Windows Credential Manager (via keytar), never exposed to renderer
- **Dark-mode-first UI** — Framer Motion animations, reduce-motion support

## Quick Start

### Development

```bash
npm install
npm run dev
```

### Build installer (.exe)

```bash
npm run package
```

Outputs `dist/Cloudflare Attack Watcher Setup x.y.z.exe` (NSIS installer) and a portable `.exe`.

## Setup

1. Launch the app — it opens to the **Settings** tab.
2. Paste a Cloudflare API token with **Zone.Analytics:Read** scope. Click **Save** — stored in Windows Credential Manager.
3. Add one or more **Zone IDs** from the Cloudflare dashboard (Zone Overview → Zone ID).
4. Optionally adjust poll interval (default 60s) and lookback (default 15 min).
5. Click **Start Watching**. The status pill turns green.
6. Head to **Rules** tab to configure alert conditions.

## Rules Engine

Each rule has:
- **ALL conditions** — all must match (AND logic)
- **ANY conditions** — at least one must match (OR logic)
- Both groups combined with AND

**Available fields:** `action`, `source`, `clientIp`, `country`, `ruleId`, `ruleMessage`, `zoneId`, `zoneName`

**Operators:** `eq`, `neq`, `contains`, `not_contains`, `in`, `not_in`, `regex`

Default rules on first run:
- Any `block` action → medium severity + chime
- `block` from CN/RU/KP/IR → high severity + alert sound
- `ruleMessage contains SQLi` → high severity + alarm

## Architecture

```
Electron Main (Node)
├── CloudFlareWatcher (@maggidev/cloudflare-notifier)
├── Rules engine (evaluate events against user rules)
├── Notifier (Electron Notification API + PowerShell sound playback)
├── Event log (ring buffer + JSONL rotation in %APPDATA%)
└── IPC router → Renderer (contextBridge, nodeIntegration: false)

Electron Renderer (React)
├── Zustand store (events, status, config)
├── Overview tab (Recharts sparkline, stat cards)
├── Live Logs tab (@tanstack/react-virtual, Framer Motion)
├── Rules tab (CRUD + test against last 50 events)
└── Settings tab (credentials, zones, alerts, appearance, data)
```

## Credentials & Security

- API token is stored exclusively in Windows Credential Manager via `keytar`
- The token is read only by the main process when starting the watcher
- The renderer never receives the token — only a `hasToken: boolean` flag
- Config file at `%APPDATA%\cloudflare-attack-watcher\config.json` contains only non-secret data

## Event Log

Events are persisted to `%APPDATA%\cloudflare-attack-watcher\logs\events-YYYY-MM-DD.jsonl` with 14-day rotation. Use **Settings → Open Logs Folder** or **Export Events** to access them.

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start dev server with hot reload |
| `npm run build` | Build all processes |
| `npm run package` | Build + create Windows installer |
| `npm run test` | Run unit tests (vitest) |
| `npm run typecheck` | TypeScript type checking |
