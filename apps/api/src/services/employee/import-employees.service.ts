import { createsCycle, csvToObjects, type ReportingEdge } from "@repo/core";
import { forTenant, withTenant } from "@repo/db";
import { TRPCError } from "@trpc/server";
import {
  type ImportEmployeesInput,
  importRowSchema,
  MAX_IMPORT_ROWS,
} from "../../trpc/routers/v1/authenticated/employees/schemas/import.schema";
import type { IHandlerPropsWithAuth } from "../../types/handler";
import { audit } from "../audit.service";
import { toDate } from "./create-employee.service";

export type ImportError = { row: number; message: string };

/** Header names are matched case-insensitively and ignoring spaces/underscores. */
const norm = (k: string) => k.toLowerCase().replace(/[\s_]/g, "");
const FIELDS = Object.keys(importRowSchema.shape);

/**
 * All-or-nothing: every row is validated first (shape, org names, duplicate numbers, manager
 * existence and reporting loops). Any error returns the full list and writes nothing.
 * Row numbers are spreadsheet rows (header is row 1).
 */
export class ImportEmployeesService {
  public static async execute({ ctx, input }: IHandlerPropsWithAuth<ImportEmployeesInput>) {
    const raw = csvToObjects(input.csv);
    if (raw.length === 0)
      throw new TRPCError({ code: "BAD_REQUEST", message: "CSV has no data rows" });
    if (raw.length > MAX_IMPORT_ROWS) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `At most ${MAX_IMPORT_ROWS} rows per import`,
      });
    }

    const db = forTenant(ctx.db, ctx.auth.tenantId);
    const [companies, departments, designations, grades, locations, existing] = await Promise.all([
      db.company.findMany(),
      db.department.findMany(),
      db.designation.findMany(),
      db.grade.findMany(),
      db.location.findMany(),
      db.employee.findMany({ select: { id: true, employeeNo: true, managerId: true } }),
    ]);
    const byName = (xs: { id: string; name: string }[]) =>
      new Map(xs.map(x => [x.name.toLowerCase(), x.id]));
    const lookups = {
      company: byName(companies),
      department: byName(departments),
      designation: byName(designations),
      grade: byName(grades),
      location: byName(locations),
    };
    const idToNo = new Map(existing.map(e => [e.id, e.employeeNo]));
    const knownNos = new Set(existing.map(e => e.employeeNo));
    // graph keyed by employee number so rows in the file can reference each other
    const edges: ReportingEdge[] = existing.map(e => ({
      id: e.employeeNo,
      managerId: e.managerId ? (idToNo.get(e.managerId) ?? null) : null,
    }));

    const errors: ImportError[] = [];
    const rows: { data: ReturnType<typeof importRowSchema.parse>; refs: Record<string, string> }[] =
      [];
    const fileNos = new Set<string>();
    const fileNoList = raw.map(r => {
      const entry = Object.entries(r).find(([k]) => norm(k) === "employeeno");
      return entry?.[1] ?? "";
    });
    raw.forEach((r, i) => {
      const row = i + 2;
      const fields = Object.fromEntries(FIELDS.map(f => [f, ""]));
      for (const [k, v] of Object.entries(r)) {
        const f = FIELDS.find(x => norm(x) === norm(k));
        if (f) fields[f] = v;
      }
      const parsed = importRowSchema.safeParse(fields);
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        return void errors.push({ row, message: `${issue?.path.join(".")}: ${issue?.message}` });
      }
      const d = parsed.data;
      if (knownNos.has(d.employeeNo) || fileNos.has(d.employeeNo)) {
        return void errors.push({ row, message: `employeeNo ${d.employeeNo} already exists` });
      }
      fileNos.add(d.employeeNo);
      const refs: Record<string, string> = {};
      for (const key of ["company", "department", "designation", "grade", "location"] as const) {
        if (!d[key]) continue;
        const id = lookups[key].get(d[key].toLowerCase());
        if (!id) return void errors.push({ row, message: `Unknown ${key} "${d[key]}"` });
        refs[`${key}Id`] = id;
      }
      if (d.managerEmployeeNo) {
        const m = d.managerEmployeeNo;
        if (!knownNos.has(m) && !fileNoList.includes(m)) {
          return void errors.push({ row, message: `Unknown manager "${m}"` });
        }
        if (createsCycle(d.employeeNo, m, edges)) {
          return void errors.push({ row, message: "Reporting line would form a loop" });
        }
        edges.push({ id: d.employeeNo, managerId: m });
      } else edges.push({ id: d.employeeNo, managerId: null });
      rows.push({ data: d, refs });
    });

    if (errors.length) return { created: 0, errors };
    if (input.dryRun) return { created: 0, wouldCreate: rows.length, errors };

    await withTenant(ctx.db, ctx.auth.tenantId, async tx => {
      const ids = new Map(existing.map(e => [e.employeeNo, e.id]));
      for (const { data: d, refs } of rows) {
        const e = await tx.employee.create({
          data: {
            employeeNo: d.employeeNo,
            firstName: d.firstName,
            lastName: d.lastName,
            workEmail: d.workEmail || null,
            phone: d.phone || null,
            dateOfBirth: d.dateOfBirth ? toDate(d.dateOfBirth) : null,
            joinDate: toDate(d.joinDate),
            ...refs,
          },
        });
        ids.set(d.employeeNo, e.id);
        await tx.employeeJob.create({
          data: { employeeId: e.id, effectiveFrom: toDate(d.joinDate), ...refs },
        });
      }
      // managers second, once every employee in the file has an id
      for (const { data: d } of rows) {
        const managerId = d.managerEmployeeNo ? ids.get(d.managerEmployeeNo) : undefined;
        const employeeId = ids.get(d.employeeNo);
        if (!managerId || !employeeId) continue;
        await tx.employee.update({ where: { id: employeeId }, data: { managerId } });
        await tx.employeeJob.updateMany({ where: { employeeId }, data: { managerId } });
      }
      await audit(tx, ctx, {
        action: "employee.imported",
        entity: "Employee",
        entityId: ctx.auth.tenantId,
        meta: { count: rows.length },
      });
    });
    return { created: rows.length, errors };
  }
}
