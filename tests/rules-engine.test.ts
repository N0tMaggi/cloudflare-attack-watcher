import { describe, it, expect } from "vitest";
import { evaluate } from "../src/main/rules-engine";
import type { Rule } from "../src/shared/rule-types";
import type { SecurityEvent } from "@maggidev/cloudflare-notifier";
import fixtures from "./fixtures/events.json";

const events = fixtures.map((f) => ({
  ...f.event,
  occurredAt: f.event.occurredAt ? new Date(f.event.occurredAt) : null,
})) as SecurityEvent[];

const blockCN = events[0]; // block, CN, SQLi
const challengeUS = events[1]; // managed_challenge, US
const blockRU = events[2]; // block, RU, XSS
const allowDE = events[3]; // allow, DE

function makeRule(overrides: Partial<Rule>): Rule {
  return {
    id: "test",
    name: "test",
    enabled: true,
    severity: "medium",
    match: {},
    actions: { toast: true, sound: null },
    createdAt: 0,
    ...overrides,
  };
}

describe("evaluate — empty rules", () => {
  it("returns empty array when no rules", () => {
    expect(evaluate(blockCN, [])).toEqual([]);
  });

  it("returns empty array when rules have empty match", () => {
    const rule = makeRule({ match: {} });
    expect(evaluate(blockCN, [rule])).toEqual([rule]);
  });
});

describe("evaluate — disabled rules", () => {
  it("skips disabled rules", () => {
    const rule = makeRule({ enabled: false, match: { all: [{ field: "action", op: "eq", value: "block" }] } });
    expect(evaluate(blockCN, [rule])).toEqual([]);
  });
});

describe("evaluate — eq / neq", () => {
  it("matches eq action=block", () => {
    const rule = makeRule({ match: { all: [{ field: "action", op: "eq", value: "block" }] } });
    expect(evaluate(blockCN, [rule])).toHaveLength(1);
    expect(evaluate(challengeUS, [rule])).toHaveLength(0);
  });

  it("matches neq action≠block", () => {
    const rule = makeRule({ match: { all: [{ field: "action", op: "neq", value: "block" }] } });
    expect(evaluate(blockCN, [rule])).toHaveLength(0);
    expect(evaluate(challengeUS, [rule])).toHaveLength(1);
  });
});

describe("evaluate — contains / not_contains", () => {
  it("matches contains ruleMessage SQLi", () => {
    const rule = makeRule({ match: { all: [{ field: "ruleMessage", op: "contains", value: "SQLi" }] } });
    expect(evaluate(blockCN, [rule])).toHaveLength(1);
    expect(evaluate(blockRU, [rule])).toHaveLength(0);
  });

  it("not_contains excludes match", () => {
    const rule = makeRule({ match: { all: [{ field: "ruleMessage", op: "not_contains", value: "SQLi" }] } });
    expect(evaluate(blockCN, [rule])).toHaveLength(0);
    expect(evaluate(blockRU, [rule])).toHaveLength(1);
  });
});

describe("evaluate — in / not_in", () => {
  it("matches in country [CN,RU]", () => {
    const rule = makeRule({ match: { all: [{ field: "country", op: "in", value: ["CN", "RU"] }] } });
    expect(evaluate(blockCN, [rule])).toHaveLength(1);
    expect(evaluate(blockRU, [rule])).toHaveLength(1);
    expect(evaluate(challengeUS, [rule])).toHaveLength(0);
  });

  it("not_in excludes", () => {
    const rule = makeRule({ match: { all: [{ field: "country", op: "not_in", value: ["CN", "RU"] }] } });
    expect(evaluate(allowDE, [rule])).toHaveLength(1);
    expect(evaluate(blockCN, [rule])).toHaveLength(0);
  });
});

describe("evaluate — regex", () => {
  it("matches regex on ruleMessage", () => {
    const rule = makeRule({ match: { all: [{ field: "ruleMessage", op: "regex", value: "sql|xss" }] } });
    expect(evaluate(blockCN, [rule])).toHaveLength(1);
    expect(evaluate(blockRU, [rule])).toHaveLength(1);
    expect(evaluate(allowDE, [rule])).toHaveLength(0);
  });

  it("invalid regex returns no match", () => {
    const rule = makeRule({ match: { all: [{ field: "ruleMessage", op: "regex", value: "[(invalid" }] } });
    expect(evaluate(blockCN, [rule])).toHaveLength(0);
  });
});

describe("evaluate — AND/OR logic", () => {
  it("all: requires ALL conditions", () => {
    const rule = makeRule({
      match: {
        all: [
          { field: "action", op: "eq", value: "block" },
          { field: "country", op: "eq", value: "CN" },
        ],
      },
    });
    expect(evaluate(blockCN, [rule])).toHaveLength(1);
    expect(evaluate(blockRU, [rule])).toHaveLength(0); // RU not CN
    expect(evaluate(allowDE, [rule])).toHaveLength(0);
  });

  it("any: matches if ANY condition matches", () => {
    const rule = makeRule({
      match: {
        any: [
          { field: "country", op: "eq", value: "CN" },
          { field: "country", op: "eq", value: "RU" },
        ],
      },
    });
    expect(evaluate(blockCN, [rule])).toHaveLength(1);
    expect(evaluate(blockRU, [rule])).toHaveLength(1);
    expect(evaluate(allowDE, [rule])).toHaveLength(0);
  });

  it("all + any: both must pass", () => {
    const rule = makeRule({
      match: {
        all: [{ field: "action", op: "eq", value: "block" }],
        any: [
          { field: "country", op: "eq", value: "CN" },
          { field: "country", op: "eq", value: "US" },
        ],
      },
    });
    expect(evaluate(blockCN, [rule])).toHaveLength(1); // block + CN
    expect(evaluate(blockRU, [rule])).toHaveLength(0); // block but not CN/US
    expect(evaluate(challengeUS, [rule])).toHaveLength(0); // US but not block
  });
});

describe("evaluate — multiple rules", () => {
  it("returns all matching rules", () => {
    const r1 = makeRule({ id: "r1", match: { all: [{ field: "action", op: "eq", value: "block" }] } });
    const r2 = makeRule({ id: "r2", match: { all: [{ field: "country", op: "eq", value: "CN" }] } });
    const r3 = makeRule({ id: "r3", match: { all: [{ field: "action", op: "eq", value: "allow" }] } });
    const matches = evaluate(blockCN, [r1, r2, r3]);
    expect(matches.map((r) => r.id)).toEqual(["r1", "r2"]);
  });

  it("case-insensitive matching", () => {
    const rule = makeRule({ match: { all: [{ field: "country", op: "eq", value: "cn" }] } });
    expect(evaluate(blockCN, [rule])).toHaveLength(1);
  });
});
