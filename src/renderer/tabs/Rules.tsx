import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Pencil, Trash2, ToggleLeft, ListChecks, FlaskConical, Bell, Volume2 } from "lucide-react";
import { useStore } from "../state/store";
import { useShallow } from "zustand/shallow";
import { RuleEditor } from "../components/RuleEditor";
import { invoke } from "../lib/api";
import { cn } from "../lib/cn";
import type { Rule } from "@shared/rule-types";
import { evaluate } from "@shared/rules-engine";

const SEVERITY_STYLE: Record<string, string> = {
  low: "severity-low",
  medium: "severity-medium",
  high: "severity-high",
};

export function Rules() {
  const { config, upsertRule, deleteRule } = useStore(useShallow((s) => ({
    config: s.config,
    upsertRule: s.upsertRule,
    deleteRule: s.deleteRule,
  })));
  const rules = config?.rules ?? [];

  const [editing, setEditing] = React.useState<Rule | "new" | null>(null);
  const [testResults, setTestResults] = React.useState<Map<string, number>>(new Map());

  async function handleSave(rule: Rule) {
    const updated = await invoke("rules.upsert", rule);
    upsertRule(rule);
    setEditing(null);
  }

  async function handleDelete(id: string) {
    await invoke("rules.delete", id);
    deleteRule(id);
  }

  async function handleToggle(rule: Rule) {
    const updated = { ...rule, enabled: !rule.enabled };
    await invoke("rules.upsert", updated);
    upsertRule(updated);
  }

  async function testRules() {
    const recent = await invoke("events.recent", 50);
    const results = new Map<string, number>();
    for (const r of rules) {
      const hits = recent.filter((p) => evaluate(p.event, [r]).length > 0).length;
      results.set(r.id, hits);
    }
    setTestResults(results);
  }

  return (
    <div className="flex flex-col h-full p-6 gap-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-white">Alert Rules</h1>
          <p className="text-xs text-white/40 mt-0.5">Events matching a rule trigger the configured alerts</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={testRules}
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs text-white/50 hover:text-white transition-colors"
          >
            <FlaskConical className="h-3.5 w-3.5" /> Test against last 50
          </button>
          <button
            onClick={() => setEditing("new")}
            className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover transition-colors"
          >
            <Plus className="h-3.5 w-3.5" /> New Rule
          </button>
        </div>
      </div>

      {rules.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 text-white/20">
          <ListChecks className="h-8 w-8" />
          <p className="text-sm">No rules yet — create one to get alerts</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-bg-700">
                <th className="px-4 py-2.5 text-left text-xs font-medium text-white/40">Rule</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-white/40">Severity</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-white/40">Match</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-white/40">Actions</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-white/40">Test hits</th>
                <th className="px-4 py-2.5 text-right text-xs font-medium text-white/40">Controls</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {rules.map((rule) => (
                  <motion.tr
                    key={rule.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className={cn(
                      "border-b border-border/50 hover:bg-bg-700/30 transition-colors",
                      !rule.enabled && "opacity-40"
                    )}
                  >
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-white">{rule.name}</div>
                      <div className="text-xs text-white/30 mt-0.5">ID: {rule.id.slice(0, 8)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("rounded px-2 py-0.5 text-xs font-medium capitalize", SEVERITY_STYLE[rule.severity])}>
                        {rule.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-white/50 max-w-xs">
                      {rule.match.all?.map((c, i) => (
                        <div key={i}>{c.field} {c.op} {Array.isArray(c.value) ? c.value.join(", ") : c.value}</div>
                      ))}
                      {rule.match.any?.map((c, i) => (
                        <div key={i} className="text-white/30">OR {c.field} {c.op} {Array.isArray(c.value) ? c.value.join(", ") : c.value}</div>
                      ))}
                    </td>
                    <td className="px-4 py-3 text-xs text-white/50">
                      {rule.actions.toast && (
                        <div className="flex items-center gap-1">
                          <Bell className="h-3 w-3 shrink-0" /> Toast
                        </div>
                      )}
                      {rule.actions.sound && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <Volume2 className="h-3 w-3 shrink-0" /> {rule.actions.sound}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {testResults.has(rule.id) && (
                        <span className={cn(
                          "rounded px-2 py-0.5 text-xs font-mono",
                          (testResults.get(rule.id) ?? 0) > 0 ? "text-accent bg-accent/10" : "text-white/30"
                        )}>
                          {testResults.get(rule.id)} hits
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleToggle(rule)}
                          className={cn("rounded p-1.5 transition-colors", rule.enabled ? "text-green-400 hover:text-white" : "text-white/30 hover:text-white")}
                          title={rule.enabled ? "Disable" : "Enable"}
                        >
                          <ToggleLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setEditing(rule)}
                          className="rounded p-1.5 text-white/30 hover:text-white transition-colors"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(rule.id)}
                          className="rounded p-1.5 text-white/30 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}

      {editing !== null && (
        <RuleEditor
          rule={editing === "new" ? undefined : editing}
          onSave={handleSave}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
