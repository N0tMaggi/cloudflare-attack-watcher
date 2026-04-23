import { create } from "zustand";
import type { NewEventPayload, WatcherStatus } from "@shared/ipc-types";
import type { AppConfig } from "@shared/config-schema";
import type { Rule } from "@shared/rule-types";

const MAX_EVENTS = 2000;

interface Store {
  events: NewEventPayload[];
  errors: Array<{ message: string; at: number }>;
  status: WatcherStatus;
  config: AppConfig | null;
  hasToken: boolean;
  activeTab: string;

  pushEvent: (payload: NewEventPayload) => void;
  pushError: (message: string, at: number) => void;
  setStatus: (status: WatcherStatus) => void;
  setConfig: (config: AppConfig) => void;
  setHasToken: (v: boolean) => void;
  setActiveTab: (tab: string) => void;
  upsertRule: (rule: Rule) => void;
  deleteRule: (id: string) => void;
  clearEvents: () => void;
}

export const useStore = create<Store>((set) => ({
  events: [],
  errors: [],
  status: { running: false, lastPollAt: null, errorCount: 0, zoneCount: 0, backoffMs: 0 },
  config: null,
  hasToken: false,
  activeTab: "overview",

  pushEvent: (payload) =>
    set((s) => ({
      events:
        s.events.length >= MAX_EVENTS
          ? [...s.events.slice(-(MAX_EVENTS - 1)), payload]
          : [...s.events, payload],
    })),

  pushError: (message, at) =>
    set((s) => ({ errors: [...s.errors.slice(-99), { message, at }] })),

  setStatus: (status) => set({ status }),
  setConfig: (config) => set({ config }),
  setHasToken: (hasToken) => set({ hasToken }),
  setActiveTab: (activeTab) => set({ activeTab }),

  upsertRule: (rule) =>
    set((s) => {
      if (!s.config) return {};
      const rules = s.config.rules;
      const idx = rules.findIndex((r) => r.id === rule.id);
      const updated = idx >= 0 ? rules.map((r, i) => (i === idx ? rule : r)) : [...rules, rule];
      return { config: { ...s.config, rules: updated } };
    }),

  deleteRule: (id) =>
    set((s) => {
      if (!s.config) return {};
      return { config: { ...s.config, rules: s.config.rules.filter((r) => r.id !== id) } };
    }),

  clearEvents: () => set({ events: [] }),
}));
