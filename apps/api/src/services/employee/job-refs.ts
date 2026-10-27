import { createsCycle } from "@repo/core";
import { forTenant } from "@repo/db";
import { TRPCError } from "@trpc/server";
import type { IHandlerPropsWithAuth } from "../../types/handler";

type Ctx = IHandlerPropsWithAuth<unknown>["ctx"];

export type JobRefs = {
  companyId?: string | null;
  departmentId?: string | null;
  designationId?: string | null;
  gradeId?: string | null;
  locationId?: string | null;
  managerId?: string | null;
};

/**
 * Foreign-key checks bypass RLS, so a forged id from another tenant would pass the database.
 * Look every id up through the tenant-scoped client to prove it belongs to the caller.
 */
export async function assertJobRefs(ctx: Ctx, refs: JobRefs & { userId?: string | null }) {
  const db = forTenant(ctx.db, ctx.auth.tenantId);
  const checks: [string | null | undefined, () => Promise<unknown>][] = [
    [refs.companyId, () => db.company.findUnique({ where: { id: refs.companyId ?? "" } })],
    [refs.departmentId, () => db.department.findUnique({ where: { id: refs.departmentId ?? "" } })],
    [
      refs.designationId,
      () => db.designation.findUnique({ where: { id: refs.designationId ?? "" } }),
    ],
    [refs.gradeId, () => db.grade.findUnique({ where: { id: refs.gradeId ?? "" } })],
    [refs.locationId, () => db.location.findUnique({ where: { id: refs.locationId ?? "" } })],
    [refs.managerId, () => db.employee.findUnique({ where: { id: refs.managerId ?? "" } })],
    [refs.userId, () => db.user.findUnique({ where: { id: refs.userId ?? "" } })],
  ];
  for (const [id, lookup] of checks) {
    if (id && !(await lookup()))
      throw new TRPCError({ code: "BAD_REQUEST", message: "Unknown reference" });
  }
}

/** Reject a manager assignment that would make an employee their own (indirect) boss. */
export async function assertNoCycle(ctx: Ctx, id: string, managerId: string) {
  const edges = await forTenant(ctx.db, ctx.auth.tenantId).employee.findMany({
    select: { id: true, managerId: true },
  });
  if (createsCycle(id, managerId, edges)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Reporting line would form a loop" });
  }
}
