import { forTenant } from "@repo/db";
import { describe, expect, it } from "vitest";
import { hashPassword } from "../../../../../lib/password";
import { call, deps } from "../../../../test-utils";

describe("org structure", () => {
  it("manages the department tree, guards cycles and duplicates, and enforces org:manage", async () => {
    const slug = `o-${Date.now()}`;
    const password = "correct-horse-battery";
    const session = await (
      await call()
    ).public.auth.register({ tenantName: "Acme", slug, email: "a@x.io", password });
    const adminApi = (await call(session.accessToken)).authenticated;
    const org = adminApi.orgStructure;

    expect((await org.company.list()).map(c => c.name)).toEqual(["Acme"]);

    const eng = await org.department.create({ name: "Engineering" });
    const web = await org.department.create({ name: "Web", parentId: eng.id });
    await expect(org.department.create({ name: "Web" })).rejects.toThrow(
      "Department already exists",
    );
    // Engineering under its own child would loop
    await expect(org.department.update({ id: eng.id, data: { parentId: web.id } })).rejects.toThrow(
      "ancestor",
    );
    // parent with children can't be deleted
    await expect(org.department.delete({ id: eng.id })).rejects.toThrow("in use");
    await org.department.delete({ id: web.id });

    await org.grade.create({ name: "G2", level: 2 });
    await org.grade.create({ name: "G1", level: 1 });
    expect((await org.grade.list()).map(g => g.name)).toEqual(["G1", "G2"]);

    // an Employee can read org data but not change it
    const me = await adminApi.common.me();
    const emp = await forTenant(deps.db, me.tenantId).user.create({
      data: { email: "e@x.io", passwordHash: await hashPassword(password) },
    });
    const roles = await adminApi.rbac.roles();
    await adminApi.rbac.assignRole({
      userId: emp.id,
      roleId: roles.find(r => r.name === "Employee")?.id ?? "",
    });
    const empSession = await (await call()).public.auth.login({ slug, email: "e@x.io", password });
    const empOrg = (await call(empSession.accessToken)).authenticated.orgStructure;
    expect(await empOrg.department.list()).toHaveLength(1);
    await expect(empOrg.department.create({ name: "Nope" })).rejects.toThrow(
      "Missing permission org:manage",
    );

    expect((await adminApi.auditLogs.list({ limit: 200 })).map(a => a.action)).toContain(
      "department.deleted",
    );
  });
});
