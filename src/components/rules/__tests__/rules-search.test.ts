import { filterRules, ruleServices, validateRulesSearch } from "@/components/rules/rules-search";
import type { Rule } from "@/types/api";
import { describe, expect, it } from "vitest";

const rule = (id: string, name: string, service: string): Rule => ({
  id,
  name,
  service,
  enabled: true,
  priority: 100,
  mode: "inline",
  action: { type: "fault_spec", fault_spec_id: "spec" },
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  match: {},
});

const RULES = [
  rule("r1", "hang-productcatalogservice", "productcatalogservice"),
  rule("r2", "cart-ingress-500", "cartservice"),
  rule("r3", "cart-latency", "frontend"),
];

describe("validateRulesSearch", () => {
  it("keeps what it knows and drops the rest", () => {
    expect(validateRulesSearch({})).toEqual({});
    expect(validateRulesSearch({ sort: "name" })).toEqual({ sort: "name", dir: "asc" });
    const full = { sort: "name", dir: "desc", service: "cartservice", selected: "rule-002" };
    expect(validateRulesSearch(full)).toEqual(full);
    expect(validateRulesSearch({ sort: "priority", dir: "desc" })).toEqual({});
    expect(validateRulesSearch({ sort: "name", dir: "sideways" })).toEqual({
      sort: "name",
      dir: "asc",
    });
    expect(validateRulesSearch({ service: "" })).toEqual({});
    expect(validateRulesSearch({ service: 5 })).toEqual({});
  });
});

describe("filterRules", () => {
  it("matches a query on name or service, in any case", () => {
    expect(filterRules(RULES, "CART", null).map((r) => r.id)).toEqual(["r2", "r3"]);
    expect(filterRules(RULES, "catalog", null).map((r) => r.id)).toEqual(["r1"]);
  });

  it("keeps one service exactly", () => {
    expect(filterRules(RULES, "", "cartservice").map((r) => r.id)).toEqual(["r2"]);
    expect(filterRules(RULES, "", "cart").map((r) => r.id)).toEqual([]);
  });

  it("applies both", () => {
    expect(filterRules(RULES, "latency", "frontend").map((r) => r.id)).toEqual(["r3"]);
    expect(filterRules(RULES, "ingress", "frontend")).toEqual([]);
  });
});

describe("ruleServices", () => {
  it("lists each service once, sorted, then an unknown current one", () => {
    expect(ruleServices(RULES, null)).toEqual(["cartservice", "frontend", "productcatalogservice"]);
    expect(ruleServices(RULES, "frontend")).toEqual([
      "cartservice",
      "frontend",
      "productcatalogservice",
    ]);
    expect(ruleServices(RULES, "adservice")).toEqual([
      "cartservice",
      "frontend",
      "productcatalogservice",
      "adservice",
    ]);
  });
});
