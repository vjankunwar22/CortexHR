import { describe, expect, it } from "vitest";
import { toTenantDate } from "./date";

describe("toTenantDate", () => {
  it("rolls the date forward in zones ahead of UTC", () => {
    const t = new Date("2026-01-31T20:00:00Z");
    expect(toTenantDate(t, "UTC")).toBe("2026-01-31");
    expect(toTenantDate(t, "Asia/Kathmandu")).toBe("2026-02-01");
  });
  it("rolls the date back in zones behind UTC", () => {
    expect(toTenantDate(new Date("2026-01-01T02:00:00Z"), "America/New_York")).toBe("2025-12-31");
  });
});
