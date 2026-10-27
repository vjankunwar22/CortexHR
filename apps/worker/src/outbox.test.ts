import { getDb, withTenant } from "@repo/db";
import type { Queue } from "bullmq";
import { expect, it, vi } from "vitest";
import { env } from "./env";
import { publishOutbox } from "./outbox";

it("publishes outbox rows across tenants exactly once", async () => {
  const app = getDb(env.DATABASE_URL, "test");
  const worker = getDb(env.WORKER_DATABASE_URL, "test");
  const tenant = await app.tenant.create({ data: { name: "o", slug: `o-${Date.now()}` } });
  const row = await withTenant(app, tenant.id, tx =>
    tx.outbox.create({
      data: { type: "system.ping", payload: { sentAt: new Date().toISOString() } },
    }),
  );
  // the app role can't see the publisher's view, and unscoped it sees nothing
  expect(await app.outbox.findMany()).toEqual([]);

  const add = vi.fn();
  const log = { error: vi.fn() };
  expect(await publishOutbox(worker, { add } as unknown as Queue, log)).toBeGreaterThanOrEqual(1);
  expect(add).toHaveBeenCalledWith(
    "system.ping",
    expect.anything(),
    expect.objectContaining({ jobId: row.id }),
  );
  const before = add.mock.calls.length;
  await publishOutbox(worker, { add } as unknown as Queue, log);
  expect(add.mock.calls.length).toBe(before); // already marked published
  await app.$disconnect();
  await worker.$disconnect();
});
