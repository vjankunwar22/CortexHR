import { afterAll, expect, it } from "vitest";
import { getDb, forTenant } from "./index";

// Needs the dev Postgres with migrations applied; connects as the non-superuser app role.
const appUrl = (
  process.env.DATABASE_URL ?? "postgresql://cortexhr:cortexhr@localhost:5433/cortexhr"
).replace(/\/\/[^@]*@/, "//cortexhr_app:cortexhr_app@");
const db = getDb(appUrl);
afterAll(() => db.$disconnect());

it("tenant A cannot read or write tenant B data", async () => {
  const s = Date.now().toString();
  const [a, b] = await Promise.all(
    ["a", "b"].map(n => db.tenant.create({ data: { name: n, slug: `${n}-${s}` } })),
  );
  await forTenant(db, a!.id).user.create({ data: { email: "x@a.io", passwordHash: "h" } });
  await forTenant(db, b!.id).user.create({ data: { email: "x@b.io", passwordHash: "h" } });

  const seenByA = await forTenant(db, a!.id).user.findMany();
  expect(seenByA.map(u => u.email)).toEqual(["x@a.io"]);
  expect(
    await forTenant(db, a!.id).user.updateMany({
      data: { passwordHash: "z" },
      where: { email: "x@b.io" },
    }),
  ).toEqual({ count: 0 });
  // forged tenantId on write is rejected by WITH CHECK
  await expect(
    forTenant(db, a!.id).user.create({
      data: { tenantId: b!.id, email: "evil@b.io", passwordHash: "h" },
    }),
  ).rejects.toThrow();
  // raw client with no tenant set sees nothing
  expect(await db.user.findMany()).toEqual([]);
});
