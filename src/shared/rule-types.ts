import type { SecurityEvent } from "@maggidev/cloudflare-notifier";

export type ConditionOp = "eq" | "neq" | "contains" | "not_contains" | "in" | "not_in" | "regex" | "gt" | "lt";

export type EventField = keyof Pick<
  SecurityEvent,
  "action" | "source" | "clientIp" | "country" | "ruleId" | "ruleMessage" | "zoneId" | "zoneName"
>;

export interface Condition {
  field: EventField;
  op: ConditionOp;
  value: string | string[];
}

export type Severity = "low" | "medium" | "high";

export interface RuleActions {
  toast: boolean;
  sound: string | null;
}

export interface Rule {
  id: string;
  name: string;
  enabled: boolean;
  severity: Severity;
  match: {
    all?: Condition[];
    any?: Condition[];
  };
  actions: RuleActions;
  createdAt: number;
}

export const DEFAULT_RULES: Rule[] = [
  {
    id: "default-block",
    name: "Any block action",
    enabled: true,
    severity: "medium",
    match: { all: [{ field: "action", op: "eq", value: "block" }] },
    actions: { toast: true, sound: "chime" },
    createdAt: Date.now(),
  },
  {
    id: "default-hostile-country",
    name: "Traffic from high-risk countries",
    enabled: true,
    severity: "high",
    match: {
      all: [
        { field: "country", op: "in", value: ["CN", "RU", "KP", "IR"] },
        { field: "action", op: "eq", value: "block" },
      ],
    },
    actions: { toast: true, sound: "alert" },
    createdAt: Date.now(),
  },
  {
    id: "default-sqli",
    name: "SQL injection attempt",
    enabled: true,
    severity: "high",
    match: { all: [{ field: "ruleMessage", op: "contains", value: "SQLi" }] },
    actions: { toast: true, sound: "alarm" },
    createdAt: Date.now(),
  },
];
