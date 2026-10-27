export type ReportingEdge = { id: string; managerId: string | null };

/** `rootId` plus everyone who reports to it, directly or through other managers. Cycle-safe. */
export function teamIds(rootId: string, edges: readonly ReportingEdge[]): string[] {
  const byManager = new Map<string, string[]>();
  for (const e of edges) {
    if (e.managerId) byManager.set(e.managerId, [...(byManager.get(e.managerId) ?? []), e.id]);
  }
  const seen = new Set([rootId]);
  const queue = [rootId];
  for (let id = queue.shift(); id; id = queue.shift()) {
    for (const child of byManager.get(id) ?? []) {
      if (!seen.has(child)) {
        seen.add(child);
        queue.push(child);
      }
    }
  }
  return [...seen];
}

/** True when making `managerId` the manager of `id` would create a loop. */
export function createsCycle(id: string, managerId: string, edges: readonly ReportingEdge[]) {
  return teamIds(id, edges).includes(managerId);
}
