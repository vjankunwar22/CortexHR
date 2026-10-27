import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { errorMessage } from "../lib/permissions";
import { useTRPC } from "../trpc";

type Node = {
  id: string;
  firstName: string;
  lastName: string;
  managerId: string | null;
  designation: { name: string } | null;
};

/** Nested list: a person whose manager isn't visible to the caller (e.g. a manager's own view) becomes a root. */
export function OrgChartPage() {
  const trpc = useTRPC();
  const q = useQuery(trpc.v1.authenticated.employees.orgChart.queryOptions());

  const { roots, children } = useMemo(() => {
    const nodes: Node[] = q.data ?? [];
    const ids = new Set(nodes.map(n => n.id));
    const children = new Map<string, Node[]>();
    for (const n of nodes) {
      if (n.managerId && ids.has(n.managerId))
        children.set(n.managerId, [...(children.get(n.managerId) ?? []), n]);
    }
    return { roots: nodes.filter(n => !n.managerId || !ids.has(n.managerId)), children };
  }, [q.data]);

  const render = (n: Node, seen: Set<string>) => (
    <li key={n.id}>
      <Link to="/employees/$id" params={{ id: n.id }} className="text-brand underline">
        {n.firstName} {n.lastName}
      </Link>
      {n.designation && <span className="text-sm text-muted"> · {n.designation.name}</span>}
      {!seen.has(n.id) && children.get(n.id) && (
        <ul className="ml-5 border-l border-line pl-3">
          {children.get(n.id)?.map(c => render(c, new Set(seen).add(n.id)))}
        </ul>
      )}
    </li>
  );

  return (
    <section className="flex flex-col gap-3">
      <h1 className="text-xl font-semibold">Org chart</h1>
      {q.isError && (
        <p role="alert" className="text-danger">
          {errorMessage(q.error)}
        </p>
      )}
      {q.isPending && <p className="text-muted">Loading…</p>}
      {q.data && roots.length === 0 && <p className="text-muted">No employees yet</p>}
      <ul className="flex flex-col gap-2">{roots.map(r => render(r, new Set()))}</ul>
    </section>
  );
}
