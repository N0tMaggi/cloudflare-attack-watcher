import React from "react";
import { motion } from "framer-motion";
import { Shield, Ban, Siren, Globe, Play, Square } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { format, subMinutes } from "date-fns";
import { useStore } from "../state/store";
import { useShallow } from "zustand/shallow";
import { StatCard } from "../components/StatCard";
import { EventRow } from "../components/EventRow";
import { invoke } from "../lib/api";
import { cn } from "../lib/cn";

function useSparklineData(events: ReturnType<typeof useStore>["events"]) {
  return React.useMemo(() => {
    const now = new Date();
    const buckets: { time: string; count: number }[] = [];
    for (let i = 59; i >= 0; i--) {
      const bucketStart = subMinutes(now, i + 1).getTime();
      const bucketEnd = subMinutes(now, i).getTime();
      const count = events.filter((e) => {
        const t = e.event.occurredAt ? new Date(e.event.occurredAt).getTime() : 0;
        return t >= bucketStart && t < bucketEnd;
      }).length;
      buckets.push({ time: format(subMinutes(now, i), "HH:mm"), count });
    }
    return buckets;
  }, [events]);
}

export function Overview() {
  const { events, status, config, setConfig } = useStore(useShallow((s) => ({
    events: s.events,
    status: s.status,
    config: s.config,
    setConfig: s.setConfig,
  })));

  const sparkData = useSparklineData(events);

  const stats = React.useMemo(() => {
    const since24h = Date.now() - 24 * 60 * 60 * 1000;
    const recent = events.filter((e) => {
      const t = e.event.occurredAt ? new Date(e.event.occurredAt).getTime() : 0;
      return t >= since24h;
    });
    const blocked = recent.filter((e) => e.event.action === "block").length;
    const challenged = recent.filter((e) =>
      ["challenge", "jschallenge", "managed_challenge"].includes(e.event.action ?? "")
    ).length;
    const countryCounts = recent.reduce<Record<string, number>>((acc, e) => {
      const c = e.event.country ?? "?";
      acc[c] = (acc[c] ?? 0) + 1;
      return acc;
    }, {});
    const topCountry = Object.entries(countryCounts).sort(([, a], [, b]) => b - a)[0]?.[0] ?? "—";
    return { total: recent.length, blocked, challenged, topCountry };
  }, [events]);

  const recentNotable = React.useMemo(() => {
    return [...events]
      .reverse()
      .filter((e) => e.matchedRules.length > 0 || e.event.action === "block")
      .slice(0, 10);
  }, [events]);

  async function toggleWatcher() {
    if (status.running) {
      await invoke("watcher.stop");
    } else {
      await invoke("watcher.start");
    }
  }

  return (
    <div className="flex flex-col gap-5 p-6 overflow-y-auto h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-white">Overview</h1>
          <p className="text-xs text-white/40 mt-0.5">Last 24 hours across {status.zoneCount} zone{status.zoneCount !== 1 ? "s" : ""}</p>
        </div>
        <button
          onClick={toggleWatcher}
          className={cn(
            "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all",
            status.running
              ? "border border-red-400/30 bg-red-400/10 text-red-400 hover:bg-red-400/20"
              : "border border-accent/30 bg-accent/10 text-accent hover:bg-accent/20"
          )}
        >
          {status.running ? <><Square className="h-3.5 w-3.5" /> Stop Watching</> : <><Play className="h-3.5 w-3.5" /> Start Watching</>}
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Events (24h)" value={stats.total} icon={Shield} />
        <StatCard label="Blocked" value={stats.blocked} icon={Ban} color="red" />
        <StatCard label="Challenged" value={stats.challenged} icon={Siren} color="amber" />
        <StatCard label="Top Country" value={stats.topCountry} icon={Globe} color="blue" animate={false} />
      </div>

      <div className="rounded-xl border border-border bg-bg-700 p-4">
        <h2 className="text-xs font-medium text-white/50 uppercase tracking-widest mb-4">Events/min (last 60 min)</h2>
        <ResponsiveContainer width="100%" height={120}>
          <AreaChart data={sparkData} margin={{ top: 4, right: 0, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="time"
              tick={{ fontSize: 10, fill: "#ffffff30" }}
              tickLine={false}
              axisLine={false}
              interval={9}
            />
            <YAxis tick={{ fontSize: 10, fill: "#ffffff30" }} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip
              contentStyle={{ background: "#161820", border: "1px solid #1e2130", borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: "#ffffff80" }}
              itemStyle={{ color: "#f97316" }}
            />
            <Area
              type="monotone"
              dataKey="count"
              stroke="#f97316"
              strokeWidth={1.5}
              fill="url(#areaGrad)"
              dot={false}
              activeDot={{ r: 3, fill: "#f97316" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-xl border border-border bg-bg-700 overflow-hidden flex-1">
        <div className="border-b border-border px-4 py-3 flex items-center justify-between">
          <h2 className="text-xs font-medium text-white/50 uppercase tracking-widest">Recent Notable Events</h2>
          <span className="text-xs text-white/30">{recentNotable.length}</span>
        </div>
        {recentNotable.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-white/20 text-sm">
            No notable events yet
          </div>
        ) : (
          recentNotable.map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
              <EventRow payload={p} isHighSeverity={false} />
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
