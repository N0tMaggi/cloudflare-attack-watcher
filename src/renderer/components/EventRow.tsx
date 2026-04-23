import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronRight, Flag } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "../lib/cn";
import type { NewEventPayload } from "@shared/ipc-types";

const ACTION_COLORS: Record<string, string> = {
  block: "text-red-400 bg-red-400/10",
  challenge: "text-amber-400 bg-amber-400/10",
  jschallenge: "text-yellow-400 bg-yellow-400/10",
  managed_challenge: "text-orange-400 bg-orange-400/10",
  log: "text-blue-400 bg-blue-400/10",
  allow: "text-green-400 bg-green-400/10",
};

interface EventRowProps {
  payload: NewEventPayload;
  isHighSeverity?: boolean;
  style?: React.CSSProperties;
}

export function EventRow({ payload, isHighSeverity, style }: EventRowProps) {
  const [expanded, setExpanded] = React.useState(false);
  const [glowing, setGlowing] = React.useState(isHighSeverity ?? false);
  const { event, matchedRules } = payload;

  React.useEffect(() => {
    if (!isHighSeverity) return;
    setGlowing(true);
    const t = setTimeout(() => setGlowing(false), 900);
    return () => clearTimeout(t);
  }, [isHighSeverity]);

  const actionColor = ACTION_COLORS[event.action?.toLowerCase() ?? ""] ?? "text-gray-400 bg-gray-400/10";
  const time = event.occurredAt ? formatDistanceToNow(new Date(event.occurredAt), { addSuffix: true }) : "—";

  return (
    <div style={style} className={cn("border-b border-border/50 transition-colors", glowing && "pulse-glow")}>
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-bg-700/50 transition-colors group"
      >
        <span className="text-white/20 group-hover:text-white/40 transition-colors shrink-0">
          {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
        </span>

        <span
          className={cn(
            "shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
            actionColor
          )}
        >
          {event.action ?? "—"}
        </span>

        <span className="font-mono text-xs text-white/70 shrink-0 w-32">{event.clientIp ?? "—"}</span>

        <div className="flex items-center gap-1 shrink-0">
          <Flag className="h-3 w-3 text-white/30" />
          <span className="text-xs text-white/50">{event.country ?? "—"}</span>
        </div>

        <span className="flex-1 truncate text-xs text-white/40">{event.ruleMessage || event.ruleId || "—"}</span>

        {matchedRules.length > 0 && (
          <span className="shrink-0 text-[10px] text-accent/70 font-medium">{matchedRules.length} rule{matchedRules.length !== 1 ? "s" : ""}</span>
        )}

        <span className="shrink-0 text-[11px] text-white/25">{time}</span>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-3 pt-1 grid grid-cols-2 gap-x-8 gap-y-2 text-xs border-t border-border/30 bg-bg-900/50">
              {[
                ["Zone", event.zoneName || event.zoneId],
                ["Ray ID", event.rayId || "—"],
                ["Source", event.source || "—"],
                ["Rule ID", event.ruleId || "—"],
                ["Time", event.occurredAt ? new Date(event.occurredAt).toLocaleString() : "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex gap-2">
                  <span className="text-white/30 shrink-0 w-20">{k}</span>
                  <span data-selectable className="text-white/60 truncate font-mono">{v}</span>
                </div>
              ))}

              <div className="col-span-2 mt-2">
                <div className="text-white/30 mb-1">Raw payload</div>
                <pre
                  data-selectable
                  className="bg-bg-900 rounded p-2 text-[11px] text-white/50 overflow-auto max-h-48 font-mono"
                >
                  {JSON.stringify(event.raw, null, 2)}
                </pre>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
