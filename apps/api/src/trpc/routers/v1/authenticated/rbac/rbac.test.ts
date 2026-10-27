import { forTenant } from "@repo/db";
import { describe, expect, it } from "vitest";
import { hashPassword } from "../../../../../lib/password";
import { call, deps } from "../../../../test-utils";

describe("rbac", () => {
  it("first user is Super Admin; a plain Employee is forbidden from managing roles", async () => {
    const slug = `r-${Date.now()}`;
    const password = "correct-horse-battery";
    const admin = await (
      await call()
    ).public.auth.register({ tenantName: "Acme", slug, email: "a@x.io", password });
    const adminApi = (await call(admin.accessToken)).authenticated;
    expect((await adminApi.common.myPermissions()).length).toBeGreaterThan(5);

    const roles = await adminApi.rbac.roles();
    expect(roles.map(r => r.name).sort()).toEqual([
      "Employee",
      "HR Admin",
      "Manager",
      "Super Admin",
    ]);

    // a second user (employee creation lands with the employee module, so insert directly)
    const me = await adminApi.common.me();
    const db = forTenant(deps.db, me.tenantId);
    const emp = await db.user.create({
      data: { email: "e@x.io", passwordHash: await hashPassword(password) },
    });
    await adminApi.rbac.assignRole({
      userId: emp.id,
      roleId: roles.find(r => r.name === "Employee")?.id ?? "",
    });

    // the assignment was audited; the app role can't rewrite the log
    expect((await adminApi.auditLogs.list()).map(a => a.action)).toEqual([
      "role.assigned",
      "tenant.registered",
    ]);
    await expect(db.auditLog.updateMany({ data: { action: "x" } })).rejects.toThrow();

    const session = await (await call()).public.auth.login({ slug, email: "e@x.io", password });
    const empApi = (await call(session.accessToken)).authenticated;
    expect(await empApi.common.myPermissions()).toContainEqual({
      permission: "employee:read",
      scope: "OWN",
    });
    await expect(empApi.auditLogs.list()).rejects.toThrow("Missing permission audit:read");
    await expect(empApi.rbac.roles()).rejects.toThrow("Missing permission role:manage");
  });
});
