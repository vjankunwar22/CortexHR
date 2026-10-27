import { Button, Input, Modal, Table, useToast } from "@repo/web-ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { errorMessage, usePermissions } from "../lib/permissions";
import { useTRPC } from "../trpc";

const LIMIT = 20;

export function EmployeesPage() {
  const trpc = useTRPC();
  const { can } = usePermissions();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);

  const list = useQuery(
    trpc.v1.authenticated.employees.list.queryOptions({
      page,
      limit: LIMIT,
      search: search || undefined,
    }),
  );
  const total = list.data?.total ?? 0;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <h1 className="mr-auto text-xl font-semibold">Employees</h1>
        <Input
          label="Search"
          type="search"
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Name, number or email"
        />
        {can("employee:import") && (
          <Button variant="secondary" onClick={() => setImporting(true)}>
            Import CSV
          </Button>
        )}
        {can("employee:write") && <Button onClick={() => setAdding(true)}>Add employee</Button>}
      </div>

      {list.isError && (
        <p role="alert" className="text-danger">
          {errorMessage(list.error)}
        </p>
      )}
      <Table
        rows={list.data?.items ?? []}
        rowKey={e => e.id}
        empty={list.isPending ? "Loading…" : "No employees yet"}
        columns={[
          { header: "No.", cell: e => e.employeeNo },
          {
            header: "Name",
            cell: e => (
              <Link to="/employees/$id" params={{ id: e.id }} className="text-brand underline">
                {e.firstName} {e.lastName}
              </Link>
            ),
          },
          { header: "Email", cell: e => e.workEmail ?? "—" },
          { header: "Status", cell: e => e.status },
        ]}
      />
      <div className="flex items-center gap-3 text-sm text-muted">
        <Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
          Previous
        </Button>
        <span>
          Page {page} of {Math.max(1, Math.ceil(total / LIMIT))} · {total} total
        </span>
        <Button
          variant="secondary"
          disabled={page * LIMIT >= total}
          onClick={() => setPage(page + 1)}>
          Next
        </Button>
      </div>

      <AddEmployeeModal open={adding} onClose={() => setAdding(false)} />
      <ImportModal open={importing} onClose={() => setImporting(false)} />
    </section>
  );
}

function AddEmployeeModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const toast = useToast();
  const create = useMutation(
    trpc.v1.authenticated.employees.create.mutationOptions({
      onSuccess: () => {
        void qc.invalidateQueries({ queryKey: trpc.v1.authenticated.employees.list.queryKey() });
        toast("Employee added");
        onClose();
      },
      onError: e => toast(errorMessage(e), "error"),
    }),
  );

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    create.mutate({
      employeeNo: String(f.get("employeeNo")),
      firstName: String(f.get("firstName")),
      lastName: String(f.get("lastName")),
      workEmail: String(f.get("workEmail")) || null,
      joinDate: String(f.get("joinDate")),
    });
  }

  return (
    <Modal open={open} onClose={onClose} title="Add employee">
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Input label="Employee no." name="employeeNo" required />
        <Input label="First name" name="firstName" required />
        <Input label="Last name" name="lastName" required />
        <Input label="Work email" name="workEmail" type="email" />
        <Input label="Join date" name="joinDate" type="date" required />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={create.isPending}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}

const TEMPLATE =
  "employeeNo,firstName,lastName,workEmail,phone,dateOfBirth,joinDate,company,department,designation,grade,location,managerEmployeeNo\n";

function ImportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const toast = useToast();
  const [csv, setCsv] = useState("");
  const run = useMutation(
    trpc.v1.authenticated.employees.import.mutationOptions({
      onSuccess: (res, vars) => {
        if (res.errors.length === 0 && !vars.dryRun) {
          void qc.invalidateQueries({ queryKey: trpc.v1.authenticated.employees.list.queryKey() });
          toast(`Imported ${res.created} employees`);
          setCsv("");
          onClose();
        }
      },
      onError: e => toast(errorMessage(e), "error"),
    }),
  );
  const result = run.data;

  return (
    <Modal open={open} onClose={onClose} title="Import employees from CSV">
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted">
          Columns: <code>{TEMPLATE.trim()}</code>. Departments, grades and other org values are
          matched by name. The manager is an employee number. Nothing is saved if any row has an
          error.
        </p>
        <input
          type="file"
          accept=".csv,text/csv"
          aria-label="CSV file"
          onChange={async e => setCsv((await e.target.files?.[0]?.text()) ?? "")}
        />
        {result && result.errors.length > 0 && (
          <ul role="alert" className="max-h-40 overflow-auto text-sm text-danger">
            {result.errors.map(er => (
              <li key={`${er.row}-${er.message}`}>
                Row {er.row}: {er.message}
              </li>
            ))}
          </ul>
        )}
        {result && result.errors.length === 0 && run.variables?.dryRun && (
          <p className="text-sm text-success">
            Looks good: {result.wouldCreate} employees ready to import.
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="secondary"
            disabled={!csv || run.isPending}
            onClick={() => run.mutate({ csv, dryRun: true })}>
            Check file
          </Button>
          <Button
            disabled={!csv || run.isPending}
            onClick={() => run.mutate({ csv, dryRun: false })}>
            Import
          </Button>
        </div>
      </div>
    </Modal>
  );
}
