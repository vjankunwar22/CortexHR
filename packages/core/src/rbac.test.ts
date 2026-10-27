import { describe, expect, it } from "vitest";
import { DEFAULT_ROLES, PERMISSIONS, resolveScope } from "./rbac";

describe("resolveScope", () => {
  it("returns null without a grant and the widest scope across roles", () => {
    expect(resolveScope([], "employee:read")).toBeNull();
    const grants = [...(DEFAULT_ROLES.Employee ?? []), ...(DEFAULT_ROLES.Manager ?? [])];
    expect(resolveScope(grants, "employee:read")).toBe("TEAM");
    expect(resolveScope(grants, "employee:write")).toBeNull();
  });
  it("default roles only reference known permissions; Super Admin has all", () => {
    for (const grants of Object.values(DEFAULT_ROLES))
      for (const g of grants) expect(PERMISSIONS).toContain(g.permission);
    expect(DEFAULT_ROLES["Super Admin"]).toHaveLength(PERMISSIONS.length);
  });
});
