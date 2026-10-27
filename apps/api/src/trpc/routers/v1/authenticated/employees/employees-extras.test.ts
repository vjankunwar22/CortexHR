import { describe, expect, it } from "vitest";
import { call } from "../../../../test-utils";

async function setup() {
  const s = await (
    await call()
  ).public.auth.register({
    tenantName: "Acme",
    slug: `i-${Date.now()}-${Math.floor(Math.random() * 1e4)}`,
    email: "a@x.io",
    password: "correct-horse-battery",
  });
  return (await call(s.accessToken)).authenticated;
}

const header =
  "employeeNo,firstName,lastName,workEmail,joinDate,department,grade,managerEmployeeNo";

describe("employee import, contacts and bank", () => {
  it("imports a valid CSV with managers and org names, and reports every bad row without writing", async () => {
    const api = await setup();
    await api.orgStructure.department.create({ name: "Engineering" });
    await api.orgStructure.grade.create({ name: "G1", level: 1 });

    const good = [
      header,
      "E1,Ann,Lee,ann@x.io,2026-01-05,Engineering,G1,",
      'E2,"Bo, Jr",Kim,,2026-02-01,engineering,,E1',
      "E3,Cy,Roe,,2026-02-01,,,E2",
    ].join("\n");
    expect(await api.employees.import({ csv: good, dryRun: true })).toMatchObject({
      created: 0,
      wouldCreate: 3,
    });
    expect((await api.employees.list()).total).toBe(0);
    expect(await api.employees.import({ csv: good })).toMatchObject({ created: 3, errors: [] });

    const list = await api.employees.list();
    expect(list.total).toBe(3);
    const e2 = list.items.find(e => e.employeeNo === "E2");
    expect(e2?.firstName).toBe("Bo, Jr");
    expect(e2?.managerId).toBe(list.items.find(e => e.employeeNo === "E1")?.id);
    // org chart nests by managerId and includes the title relation
    expect((await api.employees.orgChart()).map(n => n.id).sort()).toEqual(
      list.items.map(e => e.id).sort(),
    );

    const bad = [
      header,
      "E1,Dup,Lee,,2026-01-05,,,",
      "E4,,Roe,,2026-01-05,,,",
      "E5,Eve,Roe,not-an-email,2026-01-05,,,",
      "E6,Fay,Roe,,2026-01-05,Nowhere,,",
      "E7,Gus,Roe,,2026-01-05,,,E99",
      "E8,Hal,Roe,,2026-01-05,,,E9",
      "E9,Ivy,Roe,,2026-01-05,,,E8",
    ].join("\n");
    const res = await api.employees.import({ csv: bad });
    expect(res.created).toBe(0);
    expect(res.errors.map(e => e.row)).toEqual([2, 3, 4, 5, 6, 8]);
    expect(res.errors[0]?.message).toContain("already exists");
    expect(res.errors[3]?.message).toContain('Unknown department "Nowhere"');
    expect(res.errors[5]?.message).toContain("loop");
    expect((await api.employees.list()).total).toBe(3);
  });

  it("stores emergency contacts and gates bank details behind employee:write", async () => {
    const api = await setup();
    const emp = await api.employees.create({
      employeeNo: "E1",
      firstName: "Ann",
      lastName: "Lee",
      joinDate: "2026-01-01",
    });
    await api.employees.emergencyContacts.add({
      employeeId: emp.id,
      name: "Mum",
      relationship: "Parent",
      phone: "555-0100",
    });
    const [c] = await api.employees.emergencyContacts.list({ id: emp.id });
    expect(c?.name).toBe("Mum");
    await api.employees.emergencyContacts.remove({ id: c?.id ?? "" });
    expect(await api.employees.emergencyContacts.list({ id: emp.id })).toEqual([]);

    expect(await api.employees.bankAccount.get({ id: emp.id })).toBeNull();
    await api.employees.bankAccount.set({
      employeeId: emp.id,
      bankName: "B",
      accountName: "Ann Lee",
      accountNumber: "12345678",
    });
    await api.employees.bankAccount.set({
      employeeId: emp.id,
      bankName: "B2",
      accountName: "Ann Lee",
      accountNumber: "87654321",
    });
    expect((await api.employees.bankAccount.get({ id: emp.id }))?.bankName).toBe("B2");
    // the employee record itself never carries bank data
    expect(await api.employees.get({ id: emp.id })).not.toHaveProperty("bankAccount");
  });
});
