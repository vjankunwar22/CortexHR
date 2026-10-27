import { describe, expect, it } from "vitest";
import { createsCycle, teamIds } from "./org-chart";

const edges = [
  { id: "ceo", managerId: null },
  { id: "vp", managerId: "ceo" },
  { id: "dev", managerId: "vp" },
  { id: "ops", managerId: "ceo" },
];

describe("org chart", () => {
  it("collects direct and indirect reports", () => {
    expect(teamIds("vp", edges).sort()).toEqual(["dev", "vp"]);
    expect(teamIds("dev", edges)).toEqual(["dev"]);
    expect(teamIds("ceo", edges)).toHaveLength(4);
  });
  it("detects reporting loops", () => {
    expect(createsCycle("ceo", "dev", edges)).toBe(true);
    expect(createsCycle("ceo", "ceo", edges)).toBe(true);
    expect(createsCycle("ops", "dev", edges)).toBe(false);
  });
});
