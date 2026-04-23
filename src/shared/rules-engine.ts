import type { SecurityEvent } from "@maggidev/cloudflare-notifier";
import type { Condition, ConditionOp, EventField, Rule } from "@shared/rule-types";

function getField(event: SecurityEvent, field: EventField): string {
  const val = event[field as keyof SecurityEvent];
  if (val === null || val === undefined) return "";
  return String(val);
}

function matchCondition(event: SecurityEvent, cond: Condition): boolean {
  const value = getField(event, cond.field).toLowerCase();
  const target = cond.value;

  switch (cond.op as ConditionOp) {
    case "eq":
      return value === String(target).toLowerCase();
    case "neq":
      return value !== String(target).toLowerCase();
    case "contains":
      return value.includes(String(target).toLowerCase());
    case "not_contains":
      return !value.includes(String(target).toLowerCase());
    case "in":
      return Array.isArray(target)
        ? target.map((v) => v.toLowerCase()).includes(value)
        : value === String(target).toLowerCase();
    case "not_in":
      return Array.isArray(target)
        ? !target.map((v) => v.toLowerCase()).includes(value)
        : value !== String(target).toLowerCase();
    case "regex":
      try {
        return new RegExp(String(target), "i").test(value);
      } catch {
        return false;
      }
    case "gt":
      return parseFloat(value) > parseFloat(String(target));
    case "lt":
      return parseFloat(value) < parseFloat(String(target));
    default:
      return false;
  }
}

function matchRule(event: SecurityEvent, rule: Rule): boolean {
  const { all, any } = rule.match;

  const allMatch = !all || all.length === 0 || all.every((c) => matchCondition(event, c));
  const anyMatch = !any || any.length === 0 || any.some((c) => matchCondition(event, c));

  return allMatch && anyMatch;
}

export function evaluate(event: SecurityEvent, rules: Rule[]): Rule[] {
  return rules.filter((r) => r.enabled && matchRule(event, r));
}
