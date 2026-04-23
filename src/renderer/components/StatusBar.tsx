import React from "react";
import { formatDistanceToNow } from "date-fns";
import { Activity, Clock, Globe, AlertTriangle } from "lucide-react";
import { useStore } from "../state/store";
import { useShallow } from "zustand/shallow";
import { cn } from "../lib/cn";

function useTick(intervalMs = 10000) {
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
}

export function StatusBar() {
  useTick(15000);
  const { status, events } = useStore(useShallow((s) => ({ status: s.status, events: s.events })));

  const eventsPerMin = React.useMemo(() => {
    const now = Date.now();
    const since = now - 60_000;
    return events.filter((e) => {
      const t = e.event.occurredAt ? new Date(e.event.occurredAt).getTime() : 0;
      return t >= since;
    }).length;
  }, [events]);

  return (
    <div className="flex h-7 items-center gap-6 border-t border-border bg-bg-800 px-4 text-xs text-white/40 shrink-0">
      <div className={cn("flex items-center gap-1.5", status.running && "text-status-green")}>
        <Activity className="h-3 w-3" />
        <span>{status.running ? "Polling" : "Stopped"}</span>
      </div>

      {status.lastPollAt && (
        <div className="flex items-center gap-1.5">
          <Clock className="h-3 w-3" />
          <span>Last poll {formatDistanceToNow(status.lastPollAt, { addSuffix: true })}</span>
        </div>
      )}

      <div className="flex items-center gap-1.5">
        <Globe className="h-3 w-3" />
        <span>{status.zoneCount} zone{status.zoneCount !== 1 ? "s" : ""}</span>
      </div>

      <div className="flex items-center gap-1.5">
        <Activity className="h-3 w-3" />
        <span>{eventsPerMin} events/min</span>
      </div>

      {status.errorCount > 0 && (
        <div className="flex items-center gap-1.5 text-status-red">
          <AlertTriangle className="h-3 w-3" />
          <span>{status.errorCount} error{status.errorCount !== 1 ? "s" : ""}</span>
        </div>
      )}

      <div className="ml-auto">{new Date().toLocaleTimeString()}</div>
    </div>
  );
}
