import React from "react";
import { X, Plus, Trash2 } from "lucide-react";
import { cn } from "../lib/cn";
import type { Rule, Condition, EventField, ConditionOp, Severity } from "@shared/rule-types";

const FIELDS: EventField[] = ["action", "source", "clientIp", "country", "ruleId", "ruleMessage", "zoneId", "zoneName"];
const OPS: { value: ConditionOp; label: string }[] = [
  { value: "eq", label: "equals" },
  { value: "neq", label: "not equals" },
  { value: "contains", label: "contains" },
  { value: "not_contains", label: "not contains" },
  { value: "in", label: "in list" },
  { value: "not_in", label: "not in list" },
  { value: "regex", label: "matches regex" },
];

interface Props {
  rule?: Rule;
  onSave: (rule: Rule) => void;
  onClose: () => void;
}

export function RuleEditor({ rule, onSave, onClose }: Props) {
  const [name, setName] = React.useState(rule?.name ?? "");
  const [severity, setSeverity] = React.useState<Severity>(rule?.severity ?? "medium");
  const [enabled, setEnabled] = React.useState(rule?.enabled ?? true);
  const [allConditions, setAllConditions] = React.useState<Condition[]>(rule?.match.all ?? []);
  const [anyConditions, setAnyConditions] = React.useState<Condition[]>(rule?.match.any ?? []);
  const [toast, setToast] = React.useState(rule?.actions.toast ?? true);
  const [sound, setSound] = React.useState<string | null>(rule?.actions.sound ?? "chime");

  function addCondition(type: "all" | "any") {
    const c: Condition = { field: "action", op: "eq", value: "block" };
    if (type === "all") setAllConditions((p) => [...p, c]);
    else setAnyConditions((p) => [...p, c]);
  }

  function updateCond(type: "all" | "any", idx: number, patch: Partial<Condition>) {
    const setter = type === "all" ? setAllConditions : setAnyConditions;
    setter((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  }

  function removeCond(type: "all" | "any", idx: number) {
    const setter = type === "all" ? setAllConditions : setAnyConditions;
    setter((prev) => prev.filter((_, i) => i !== idx));
  }

  function save() {
    const r: Rule = {
      id: rule?.id ?? globalThis.crypto.randomUUID(),
      name: name || "Unnamed rule",
      enabled,
      severity,
      match: {
        ...(allConditions.length > 0 ? { all: allConditions } : {}),
        ...(anyConditions.length > 0 ? { any: anyConditions } : {}),
      },
      actions: { toast, sound },
      createdAt: rule?.createdAt ?? Date.now(),
    };
    onSave(r);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-border bg-bg-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-sm font-semibold text-white">{rule ? "Edit Rule" : "New Rule"}</h2>
          <button onClick={onClose} className="text-white/40 hover:text-white transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-white/50 mb-1.5">Rule Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Block known bad IPs"
                className="w-full rounded-lg border border-border bg-bg-700 px-3 py-2 text-sm text-white placeholder-white/20 focus:border-accent/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-white/50 mb-1.5">Severity</label>
              <div className="flex gap-2">
                {(["low", "medium", "high"] as Severity[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => setSeverity(s)}
                    className={cn(
                      "flex-1 rounded-lg border py-2 text-xs font-medium capitalize transition-colors",
                      severity === s
                        ? s === "high" ? "border-red-400/50 bg-red-400/10 text-red-400"
                          : s === "medium" ? "border-amber-400/50 bg-amber-400/10 text-amber-400"
                          : "border-gray-400/50 bg-gray-400/10 text-gray-400"
                        : "border-border text-white/30 hover:text-white/50"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {(["all", "any"] as const).map((type) => {
            const conds = type === "all" ? allConditions : anyConditions;
            return (
              <div key={type}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-white/50 uppercase tracking-widest">
                    {type === "all" ? "ALL must match (AND)" : "ANY must match (OR)"}
                  </span>
                  <button
                    onClick={() => addCondition(type)}
                    className="flex items-center gap-1 text-xs text-accent hover:text-accent-hover transition-colors"
                  >
                    <Plus className="h-3 w-3" /> Add
                  </button>
                </div>
                <div className="space-y-2">
                  {conds.map((cond, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <select
                        value={cond.field}
                        onChange={(e) => updateCond(type, idx, { field: e.target.value as EventField })}
                        className="rounded border border-border bg-bg-700 px-2 py-1.5 text-xs text-white focus:outline-none focus:border-accent/50"
                      >
                        {FIELDS.map((f) => <option key={f} value={f}>{f}</option>)}
                      </select>
                      <select
                        value={cond.op}
                        onChange={(e) => updateCond(type, idx, { op: e.target.value as ConditionOp })}
                        className="rounded border border-border bg-bg-700 px-2 py-1.5 text-xs text-white focus:outline-none focus:border-accent/50"
                      >
                        {OPS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                      <input
                        value={Array.isArray(cond.value) ? cond.value.join(", ") : cond.value}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const v = (cond.op === "in" || cond.op === "not_in")
                            ? raw.split(",").map((s) => s.trim()).filter(Boolean)
                            : raw;
                          updateCond(type, idx, { value: v });
                        }}
                        placeholder={cond.op === "in" || cond.op === "not_in" ? "val1, val2, ..." : "value"}
                        className="flex-1 rounded border border-border bg-bg-700 px-2 py-1.5 text-xs text-white placeholder-white/20 focus:outline-none focus:border-accent/50"
                      />
                      <button onClick={() => removeCond(type, idx)} className="text-white/30 hover:text-red-400 transition-colors">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {conds.length === 0 && (
                    <p className="text-xs text-white/20 italic">No conditions — always {type === "all" ? "matches" : "skipped"}</p>
                  )}
                </div>
              </div>
            );
          })}

          <div>
            <label className="block text-xs text-white/50 uppercase tracking-widest mb-2">Actions</label>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={toast} onChange={(e) => setToast(e.target.checked)} className="accent-orange-500" />
                <span className="text-sm text-white/70">Windows toast notification</span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-white/70">Sound:</span>
                <select
                  value={sound ?? ""}
                  onChange={(e) => setSound(e.target.value || null)}
                  className="rounded border border-border bg-bg-700 px-2 py-1 text-xs text-white focus:outline-none focus:border-accent/50"
                >
                  <option value="">None</option>
                  <option value="chime">Chime</option>
                  <option value="alert">Alert</option>
                  <option value="alarm">Alarm</option>
                </select>
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="accent-orange-500" />
            <span className="text-sm text-white/70">Rule enabled</span>
          </label>
        </div>

        <div className="flex justify-end gap-3 border-t border-border px-6 py-4">
          <button onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm text-white/50 hover:text-white transition-colors">
            Cancel
          </button>
          <button
            onClick={save}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
          >
            Save Rule
          </button>
        </div>
      </div>
    </div>
  );
}
