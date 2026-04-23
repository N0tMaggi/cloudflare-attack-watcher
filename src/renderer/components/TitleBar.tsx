import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, Minus, Square, X, AlertCircle } from "lucide-react";
import { useStore } from "../state/store";
import { useShallow } from "zustand/shallow";
import { cn } from "../lib/cn";

export function TitleBar() {
  const status = useStore(useShallow((s) => s.status));

  const statusConfig = status.running
    ? { label: "Watching", color: "text-status-green", dot: "bg-status-green", glow: "glow-green" }
    : status.errorCount > 0
    ? { label: "Error", color: "text-status-red", dot: "bg-status-red", glow: "glow-red" }
    : { label: "Paused", color: "text-status-amber", dot: "bg-status-amber", glow: "" };

  function minimize() {
    (window as any).windowControls?.minimize();
  }
  function maximize() {
    (window as any).windowControls?.maximize();
  }
  function close() {
    (window as any).windowControls?.close();
  }

  return (
    <div className="drag flex h-10 items-center justify-between border-b border-border bg-bg-800 px-4 select-none shrink-0">
      <div className="no-drag flex items-center gap-2">
        <Shield className="h-4 w-4 text-accent" />
        <span className="text-sm font-semibold text-white/90 tracking-wide">
          Cloudflare Attack Watcher
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={statusConfig.label}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.15 }}
          className={cn(
            "no-drag flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium",
            "border border-white/10 bg-bg-700",
            statusConfig.color
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", statusConfig.dot, status.running && "animate-pulse")} />
          {statusConfig.label}
          {status.errorCount > 0 && !status.running && (
            <AlertCircle className="h-3 w-3 ml-0.5" />
          )}
        </motion.div>
      </AnimatePresence>

      <div className="no-drag flex items-center gap-1">
        <button
          onClick={minimize}
          className="flex h-7 w-7 items-center justify-center rounded hover:bg-white/10 text-white/50 hover:text-white transition-colors"
        >
          <Minus className="h-3 w-3" />
        </button>
        <button
          onClick={maximize}
          className="flex h-7 w-7 items-center justify-center rounded hover:bg-white/10 text-white/50 hover:text-white transition-colors"
        >
          <Square className="h-3 w-3" />
        </button>
        <button
          onClick={close}
          className="flex h-7 w-7 items-center justify-center rounded hover:bg-red-500/80 text-white/50 hover:text-white transition-colors"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
