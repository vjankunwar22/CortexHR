import { Button, Input, Table, useToast } from "@repo/web-ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import type { FormEvent } from "react";
import { errorMessage, usePermissions } from "../lib/permissions";
import { useTRPC } from "../trpc";

const day = (d: Date) => d.toISOString().slice(0, 10);

export function EmployeeDetailPage() {
  const { id } = useParams({ from: "/app/employees/$id" });
  const trpc = useTRPC();
  const { can } = usePermissions();
  const q = useQuery(trpc.v1.authenticated.employees.get.queryOptions({ id }));
  const names = useOrgNames();

  if (q.isPending) return <p className="text-muted">Loading…</p>;
  if (q.isError) {
    return (
      <p role="alert" className="text-danger">
        {errorMessage(q.error)}.{" "}
        <Link to="/employees" className="underline">
          Back to employees
        </Link>
      </p>
    );
  }
  const e = q.data;
  const row = (label: string, value: string | null | undefined) => (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd>{value || "—"}</dd>
    </div>
  );

  return (
    <section className="flex flex-col gap-6">
      <div>
        <Link to="/employees" className="text-sm text-muted underline">
          ← Employees
        </Link>
        <h1 className="text-xl font-semibold">
          {e.firstName} {e.lastName}
        </h1>
      </div>
      <dl className="grid max-w-2xl grid-cols-2 gap-4 text-sm">
        {row("Employee no.", e.employeeNo)}
        {row("Status", e.status)}
        {row("Work email", e.workEmail)}
        {row("Phone", e.phone)}
        {row("Joined", day(e.joinDate))}
        {row("Department", names.department(e.departmentId))}
        {row("Designation", names.designation(e.designationId))}
        {row("Grade", names.grade(e.gradeId))}
        {row("Location", names.location(e.locationId))}
      </dl>

      <div>
        <h2 className="mb-2 font-semibold">Job history</h2>
        <Table
          rows={e.jobs}
          rowKey={j => j.id}
          columns={[
            { header: "Effective", cell: j => day(j.effectiveFrom) },
            { header: "Department", cell: j => names.department(j.departmentId) || "—" },
            { header: "Designation", cell: j => names.designation(j.designationId) || "—" },
            { header: "Grade", cell: j => names.grade(j.gradeId) || "—" },
          ]}
        />
      </div>

      <EmergencyContacts employeeId={id} canWrite={can("employee:write")} />
    </section>
  );
}

/** Id → name lookups from the org lists the caller can read. */
function useOrgNames() {
  const trpc = useTRPC();
  const org = trpc.v1.authenticated.orgStructure;
  const lookup = (rows?: { id: string; name: string }[]) => (id?: string | null) =>
    rows?.find(r => r.id === id)?.name ?? "";
  return {
    department: lookup(useQuery(org.department.list.queryOptions()).data),
    designation: lookup(useQuery(org.designation.list.queryOptions()).data),
    grade: lookup(useQuery(org.grade.list.queryOptions()).data),
    location: lookup(useQuery(org.location.list.queryOptions()).data),
  };
}

function EmergencyContacts({ employeeId, canWrite }: { employeeId: string; canWrite: boolean }) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const toast = useToast();
  const api = trpc.v1.authenticated.employees.emergencyContacts;
  const list = useQuery(api.list.queryOptions({ id: employeeId }));
  const refresh = () => qc.invalidateQueries({ queryKey: api.list.queryKey({ id: employeeId }) });
  const onError = (e: unknown) => toast(errorMessage(e), "error");
  const add = useMutation(api.add.mutationOptions({ onSuccess: refresh, onError }));
  const remove = useMutation(api.remove.mutationOptions({ onSuccess: refresh, onError }));

  function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const f = new FormData(form);
    add.mutate(
      {
        employeeId,
        name: String(f.get("name")),
        relationship: String(f.get("relationship")),
        phone: String(f.get("phone")),
      },
      { onSuccess: () => form.reset() },
    );
  }

  return (
    <div>
      <h2 className="mb-2 font-semibold">Emergency contacts</h2>
      <Table
        rows={list.data ?? []}
        rowKey={c => c.id}
        empty="No emergency contacts"
        columns={[
          { header: "Name", cell: c => c.name },
          { header: "Relationship", cell: c => c.relationship },
          { header: "Phone", cell: c => c.phone },
          ...(canWrite
            ? [
                {
                  header: "",
                  cell: (c: { id: string; name: string }) => (
                    <Button
                      variant="secondary"
                      aria-label={`Remove ${c.name}`}
                      onClick={() => remove.mutate({ id: c.id })}>
                      Remove
                    </Button>
                  ),
                },
              ]
            : []),
        ]}
      />
      {canWrite && (
        <form onSubmit={submit} className="mt-3 flex flex-wrap items-end gap-3">
          <Input label="Name" name="name" required />
          <Input label="Relationship" name="relationship" required />
          <Input label="Phone" name="phone" required minLength={3} />
          <Button type="submit" disabled={add.isPending}>
            Add contact
          </Button>
        </form>
      )}
    </div>
  );
}
