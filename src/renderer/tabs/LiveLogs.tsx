import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Search, Pause, Play, Filter, Download, Trash2 } from "lucide-react";
import { useStore } from "../state/store";
import { useShallow } from "zustand/shallow";
import { EventRow } from "../components/EventRow";
import { invoke } from "../lib/api";
import { cn } from "../lib/cn";
import type { NewEventPayload } from "@shared/ipc-types";

const ACTIONS = ["block", "challenge", "jschallenge", "managed_challenge", "log", "allow"];

export function LiveLogs() {
  const { events, status, config } = useStore(useShallow((s) => ({
    events: s.events,
    status: s.status,
    config: s.config,
  })));

  const [paused, setPaused] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [actionFilter, setActionFilter] = React.useState<string>("");
  const [countryFilter, setCountryFilter] = React.useState("");
  const [frozenEvents, setFrozenEvents] = React.useState<NewEventPayload[]>([]);

  const parentRef = React.useRef<HTMLDivElement>(null);
  const bottomRef = React.useRef<HTMLDivElement>(null);
  const autoScrollRef = React.useRef(true);

  React.useEffect(() => {
    if (paused) {
      setFrozenEvents([...useStore.getState().events]);
    }
  }, [paused]);

  const displayEvents = paused ? frozenEvents : events;

  const filtered = React.useMemo(() => {
    let arr = [...displayEvents].reverse();
    if (search) {
      const q = search.toLowerCase();
      arr = arr.filter((e) =>
        e.event.clientIp?.toLowerCase().includes(q) ||
        e.event.country?.toLowerCase().includes(q) ||
        e.event.ruleMessage?.toLowerCase().includes(q) ||
        e.event.ruleId?.toLowerCase().includes(q) ||
        e.event.action?.toLowerCase().includes(q)
      );
    }
    if (actionFilter) arr = arr.filter((e) => e.event.action === actionFilter);
    if (countryFilter) arr = arr.filter((e) => e.event.country?.toLowerCase() === countryFilter.toLowerCase());
    return arr;
  }, [displayEvents, search, actionFilter, countryFilter]);

  const highSeverityIds = React.useMemo(() => {
    if (!config) return new Set<string>();
    return new Set(
      displayEvents
        .filter((e) => {
          const rules = config.rules.filter((r) => e.matchedRules.includes(r.id));
          return rules.some((r) => r.severity === "high");
        })
        .map((e) => e.id)
    );
  }, [displayEvents, config]);

  const rowVirtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 44,
    overscan: 10,
    measureElement: (el) => el.getBoundingClientRect().height,
  });

  React.useEffect(() => {
    if (!paused && autoScrollRef.current && parentRef.current) {
      parentRef.current.scrollTop = 0;
    }
  }, [filtered.length, paused]);

  async function clearAll() {
    useStore.getState().clearEvents();
  }

  async function exportAll() {
    const now = Date.now();
    const path = await invoke("events.exportJsonl", { from: 0, to: now });
    alert(`Exported to ${path}`);
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 border-b border-border bg-bg-800 px-4 py-3 shrink-0 flex-wrap gap-y-2">
        <div className="relative flex-1 min-w-40">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/30 pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search IP, country, rule…"
            className="w-full bg-bg-700 border border-border rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-white/20 focus:border-accent/50 focus:outline-none"
          />
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-lg border border-border bg-bg-700 px-2 py-1.5 text-xs text-white focus:outline-none focus:border-accent/50"
        >
          <option value="">All actions</option>
          {ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>

        <input
          value={countryFilter}
          onChange={(e) => setCountryFilter(e.target.value)}
          placeholder="Country (e.g. CN)"
          className="w-24 rounded-lg border border-border bg-bg-700 px-2 py-1.5 text-xs text-white placeholder-white/20 focus:outline-none focus:border-accent/50 uppercase"
        />

        <div className="flex items-center gap-1 ml-auto">
          <span className="text-xs text-white/30 mr-2">{filtered.length.toLocaleString()} events</span>

          <button
            onClick={() => setPaused((v) => !v)}
            className={cn(
              "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
              paused
                ? "border-amber-400/30 bg-amber-400/10 text-amber-400 hover:bg-amber-400/20"
                : "border-border text-white/50 hover:text-white hover:border-border-strong"
            )}
          >
            {paused ? <><Play className="h-3 w-3" /> Resume</> : <><Pause className="h-3 w-3" /> Pause</>}
          </button>

          <button
            onClick={exportAll}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs text-white/50 hover:text-white transition-colors"
          >
            <Download className="h-3 w-3" />
          </button>

          <button
            onClick={clearAll}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs text-red-400/60 hover:text-red-400 transition-colors"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 text-white/20">
          <Filter className="h-8 w-8" />
          <p className="text-sm">{events.length === 0 ? "Waiting for events…" : "No events match your filter"}</p>
        </div>
      ) : (
        <div
          ref={parentRef}
          className="flex-1 overflow-y-auto relative"
          onScroll={(e) => {
            autoScrollRef.current = (e.currentTarget as HTMLDivElement).scrollTop === 0;
          }}
        >
          <div style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: "relative" }}>
            {rowVirtualizer.getVirtualItems().map((item) => {
              const payload = filtered[item.index];
              return (
                <div
                  key={payload.id}
                  data-index={item.index}
                  ref={rowVirtualizer.measureElement}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    transform: `translateY(${item.start}px)`,
                  }}
                >
                  <EventRow
                    payload={payload}
                    isHighSeverity={highSeverityIds.has(payload.id)}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
