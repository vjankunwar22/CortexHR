import { forTenant } from "@repo/db";
import { describe, expect, it } from "vitest";
import { hashPassword } from "../../../../../lib/password";
import { call, deps } from "../../../../test-utils";

const password = "correct-horse-battery";

async function tenant(prefix: string) {
  const slug = `${prefix}-${Date.now()}`;
  const s = await (
    await call()
  ).public.auth.register({ tenantName: "Acme", slug, email: "a@x.io", password });
  const api = (await call(s.accessToken)).authenticated;
  return { slug, api, tenantId: (await api.common.me()).tenantId };
}

describe("employees", () => {
  it("scopes visibility by role, keeps job history, and rejects bad references", async () => {
    const { slug, api, tenantId } = await tenant("e");
    const roles = await api.rbac.roles();
    const roleId = (name: string) => roles.find(r => r.name === name)?.id ?? "";
    const db = forTenant(deps.db, tenantId);

    // a login for the manager and one for a plain employee
    const login = async (email: string, role: string) => {
      const user = await db.user.create({
        data: { email, passwordHash: await hashPassword(password) },
      });
      await api.rbac.assignRole({ userId: user.id, roleId: roleId(role) });
      const s = await (await call()).public.auth.login({ slug, email, password });
      return { user, api: (await call(s.accessToken)).authenticated };
    };
    const mgr = await login("m@x.io", "Manager");
    const emp = await login("e@x.io", "Employee");

    const base = { joinDate: "2026-01-01" };
    const boss = await api.employees.create({
      ...base,
      employeeNo: "E1",
      firstName: "Boss",
      lastName: "B",
      userId: mgr.user.id,
    });
    const r1 = await api.employees.create({
      ...base,
      employeeNo: "E2",
      firstName: "Rita",
      lastName: "R",
      managerId: boss.id,
      userId: emp.user.id,
    });
    const r2 = await api.employees.create({
      ...base,
      employeeNo: "E3",
      firstName: "Raj",
      lastName: "R",
      managerId: r1.id,
    });
    const outsider = await api.employees.create({
      ...base,
      employeeNo: "E4",
      firstName: "Out",
      lastName: "O",
    });

    // ALL / TEAM / OWN scopes
    expect((await api.employees.list()).total).toBe(4);
    expect((await mgr.api.employees.list()).items.map(e => e.employeeNo).sort()).toEqual([
      "E1",
      "E2",
      "E3",
    ]);
    expect((await emp.api.employees.list()).items.map(e => e.employeeNo)).toEqual(["E2"]);
    await expect(mgr.api.employees.get({ id: outsider.id })).rejects.toThrow("NOT_FOUND");
    expect((await mgr.api.employees.get({ id: r2.id })).employeeNo).toBe("E3");
    // managers and employees cannot write
    await expect(
      mgr.api.employees.create({ ...base, employeeNo: "E9", firstName: "X", lastName: "Y" }),
    ).rejects.toThrow("Missing permission employee:write");
    expect((await api.employees.list({ page: 1, limit: 20, search: "rit" })).items).toHaveLength(1);
    await expect(
      api.employees.create({ ...base, employeeNo: "E1", firstName: "Dup", lastName: "D" }),
    ).rejects.toThrow("Employee already exists");

    // effective-dated job history: a past change applies now, a future one does not
    const eng = await api.orgStructure.department.create({ name: "Engineering" });
    const ops = await api.orgStructure.department.create({ name: "Ops" });
    await api.employees.changeJob({
      employeeId: r2.id,
      effectiveFrom: "2026-02-01",
      departmentId: eng.id,
      managerId: r1.id,
    });
    await api.employees.changeJob({
      employeeId: r2.id,
      effectiveFrom: "2999-01-01",
      departmentId: ops.id,
      managerId: r1.id,
    });
    const detail = await api.employees.get({ id: r2.id });
    expect(detail.departmentId).toBe(eng.id);
    expect(detail.jobs.map(j => j.effectiveFrom.toISOString().slice(0, 10))).toEqual([
      "2999-01-01",
      "2026-02-01",
      "2026-01-01",
    ]);
    await expect(api.orgStructure.department.delete({ id: eng.id })).rejects.toThrow("in use");

    // loops and cross-tenant references are refused
    await expect(
      api.employees.changeJob({
        employeeId: boss.id,
        effectiveFrom: "2026-03-01",
        managerId: r2.id,
      }),
    ).rejects.toThrow("loop");
    const other = await tenant("x");
    const foreignDept = await other.api.orgStructure.department.create({ name: "Spy" });
    await expect(
      api.employees.changeJob({
        employeeId: r2.id,
        effectiveFrom: "2026-03-01",
        departmentId: foreignDept.id,
      }),
    ).rejects.toThrow("Unknown reference");
    expect(await other.api.employees.list()).toMatchObject({ total: 0 });
  });
});
