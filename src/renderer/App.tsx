import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { TitleBar } from "./components/TitleBar";
import { Sidebar } from "./components/Sidebar";
import { StatusBar } from "./components/StatusBar";
import { Overview } from "./tabs/Overview";
import { LiveLogs } from "./tabs/LiveLogs";
import { Rules } from "./tabs/Rules";
import { Settings } from "./tabs/Settings";
import { useStore } from "./state/store";
import { useShallow } from "zustand/shallow";
import { invoke, useIpcEvent } from "./lib/api";

const TABS: Record<string, React.ComponentType> = {
  overview: Overview,
  logs: LiveLogs,
  rules: Rules,
  settings: Settings,
};

function useWindowControls() {
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "F12") {
        // dev tools shortcut handled by electron
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
}

export default function App() {
  const { activeTab, pushEvent, pushError, setStatus, setConfig, setHasToken } = useStore(useShallow((s) => ({
    activeTab: s.activeTab,
    pushEvent: s.pushEvent,
    pushError: s.pushError,
    setStatus: s.setStatus,
    setConfig: s.setConfig,
    setHasToken: s.setHasToken,
  })));

  const [ready, setReady] = React.useState(false);

  useWindowControls();

  // Subscribe to IPC events
  useIpcEvent("event:new", (payload) => pushEvent(payload));
  useIpcEvent("event:error", ({ message, at }) => pushError(message, at));
  useIpcEvent("watcher:status", (status) => setStatus(status));

  // Bootstrap on mount
  React.useEffect(() => {
    async function init() {
      try {
        const [config, tokenExists, status, recent] = await Promise.all([
          invoke("config.get"),
          invoke("credentials.hasToken"),
          invoke("watcher.status"),
          invoke("events.recent", 200),
        ]);
        setConfig(config);
        setHasToken(tokenExists);
        setStatus(status);
        for (const p of recent) {
          pushEvent(p);
        }
      } finally {
        setReady(true);
      }
    }
    init();
  }, []);

  const TabComponent = TABS[activeTab] ?? Overview;

  return (
    <div className="flex h-screen flex-col bg-bg-900 text-white overflow-hidden">
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            {ready ? (
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.12 }}
                className="h-full overflow-hidden"
              >
                <TabComponent />
              </motion.div>
            ) : (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex h-full items-center justify-center"
              >
                <div className="flex flex-col items-center gap-3">
                  <div className="h-6 w-6 rounded-full border-2 border-accent border-t-transparent animate-spin" />
                  <p className="text-xs text-white/30">Loading…</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
      <StatusBar />
    </div>
  );
}
