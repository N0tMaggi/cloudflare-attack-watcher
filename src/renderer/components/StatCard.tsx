import React from "react";
import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { cn } from "../lib/cn";

interface StatCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  color?: "default" | "red" | "amber" | "green" | "blue";
  subtitle?: string;
  animate?: boolean;
}

const colorMap = {
  default: { text: "text-white", icon: "text-white/40", border: "border-border" },
  red: { text: "text-red-400", icon: "text-red-400/60", border: "border-red-400/20" },
  amber: { text: "text-amber-400", icon: "text-amber-400/60", border: "border-amber-400/20" },
  green: { text: "text-green-400", icon: "text-green-400/60", border: "border-green-400/20" },
  blue: { text: "text-blue-400", icon: "text-blue-400/60", border: "border-blue-400/20" },
};

function AnimatedNumber({ value }: { value: number }) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, Math.round);
  const [display, setDisplay] = React.useState(0);

  React.useEffect(() => {
    const unsub = rounded.on("change", setDisplay);
    return unsub;
  }, [rounded]);

  React.useEffect(() => {
    const controls = animate(mv, value, { duration: 0.6, ease: "easeOut" });
    return controls.stop;
  }, [value, mv]);

  return <>{display.toLocaleString()}</>;
}

export function StatCard({ label, value, icon: Icon, color = "default", subtitle, animate: doAnimate = true }: StatCardProps) {
  const c = colorMap[color];
  const isNumber = typeof value === "number";

  return (
    <motion.div
      layout
      className={cn(
        "relative flex flex-col gap-3 rounded-xl border p-4 bg-bg-700",
        c.border
      )}
    >
      <div className="flex items-start justify-between">
        <span className="text-xs font-medium text-white/50 uppercase tracking-widest">{label}</span>
        <Icon className={cn("h-4 w-4", c.icon)} />
      </div>

      <div className={cn("text-3xl font-bold tabular-nums", c.text)}>
        {isNumber && doAnimate ? <AnimatedNumber value={value as number} /> : isNumber ? (value as number).toLocaleString() : value}
      </div>

      {subtitle && (
        <div className="text-xs text-white/30">{subtitle}</div>
      )}
    </motion.div>
  );
}
