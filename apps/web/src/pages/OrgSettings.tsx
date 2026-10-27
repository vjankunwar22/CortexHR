import { Button, Input, Table, useToast } from "@repo/web-ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { errorMessage, usePermissions } from "../lib/permissions";
import { useTRPC } from "../trpc";

type Kind = "department" | "designation" | "grade" | "location";
const TABS: { kind: Kind; label: string }[] = [
  { kind: "department", label: "Departments" },
  { kind: "designation", label: "Designations" },
  { kind: "grade", label: "Grades" },
  { kind: "location", label: "Locations" },
];

export function OrgSettingsPage() {
  const [kind, setKind] = useState<Kind>("department");
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Org settings</h1>
      <CompanyCard />
      <div role="tablist" aria-label="Org entities" className="flex gap-1">
        {TABS.map(t => (
          <Button
            key={t.kind}
            role="tab"
            aria-selected={kind === t.kind}
            variant={kind === t.kind ? "primary" : "secondary"}
            onClick={() => setKind(t.kind)}>
            {t.label}
          </Button>
        ))}
      </div>
      <EntityPanel key={kind} kind={kind} />
    </section>
  );
}

function CompanyCard() {
  const trpc = useTRPC();
  const q = useQuery(trpc.v1.authenticated.orgStructure.company.list.queryOptions());
  const c = q.data?.[0];
  if (!c) return null;
  return (
    <p className="text-sm text-muted">
      <span className="font-medium text-ink">{c.name}</span> · {c.country} · {c.currency} ·{" "}
      {c.timezone}
    </p>
  );
}

function EntityPanel({ kind }: { kind: Kind }) {
  const trpc = useTRPC();
  const qc = useQueryClient();
  const toast = useToast();
  const { can } = usePermissions();
  // The four entities share list/create/delete. Typed as `department` (the superset shape for lists);
  // grade's extra `level` is added to the body below and validated by the server.
  const api = trpc.v1.authenticated.orgStructure[
    kind
  ] as typeof trpc.v1.authenticated.orgStructure.department;
  const list = useQuery(api.list.queryOptions());
  const refresh = () => qc.invalidateQueries({ queryKey: api.list.queryKey() });
  const onError = (e: unknown) => toast(errorMessage(e), "error");
  const create = useMutation(api.create.mutationOptions({ onSuccess: refresh, onError }));
  const remove = useMutation(api.delete.mutationOptions({ onSuccess: refresh, onError }));
  const canManage = can("org:manage");

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const body: Record<string, unknown> = { name: String(f.get("name")) };
    if (kind === "grade") body.level = Number(f.get("level"));
    create.mutate(body as { name: string }, { onSuccess: () => form.reset() });
  }

  const rows = (list.data ?? []) as { id: string; name: string; level?: number }[];
  return (
    <div className="flex flex-col gap-3">
      <Table
        rows={rows}
        rowKey={r => r.id}
        empty={list.isPending ? "Loading…" : "Nothing defined yet"}
        columns={[
          { header: "Name", cell: r => r.name },
          ...(kind === "grade"
            ? [{ header: "Level", cell: (r: { level?: number }) => r.level }]
            : []),
          ...(canManage
            ? [
                {
                  header: "",
                  cell: (r: { id: string; name: string }) => (
                    <Button
                      variant="secondary"
                      aria-label={`Delete ${r.name}`}
                      onClick={() => remove.mutate({ id: r.id })}>
                      Delete
                    </Button>
                  ),
                },
              ]
            : []),
        ]}
      />
      {canManage && (
        <form onSubmit={submit} className="flex items-end gap-3">
          <Input label="Name" name="name" required />
          {kind === "grade" && <Input label="Level" name="level" type="number" min={0} required />}
          <Button type="submit" disabled={create.isPending}>
            Add
          </Button>
        </form>
      )}
    </div>
  );
}
