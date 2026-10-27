/** Breadth of data a permission covers. Ordered narrowest to widest. */
export const SCOPES = ["OWN", "TEAM", "ALL"] as const;
export type Scope = (typeof SCOPES)[number];

/** Every permission the system knows. Add a key here when a module needs a new guard. */
export const PERMISSIONS = [
  "org:read",
  "org:manage",
  "employee:read",
  "employee:write",
  "employee:import",
  "role:manage",
  "audit:read",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export type Grant = { permission: string; scope: Scope };

const all = (perms: readonly Permission[]): Grant[] =>
  perms.map(permission => ({ permission, scope: "ALL" }));

/** Seeded per tenant at registration. Tenants may edit them later; `isSystem` roles can't be deleted. */
export const DEFAULT_ROLES: Record<string, Grant[]> = {
  "Super Admin": all(PERMISSIONS),
  "HR Admin": all(PERMISSIONS.filter(p => p !== "role:manage")),
  Manager: [
    { permission: "org:read", scope: "ALL" },
    { permission: "employee:read", scope: "TEAM" },
  ],
  Employee: [
    { permission: "org:read", scope: "ALL" },
    { permission: "employee:read", scope: "OWN" },
  ],
};

/** Widest scope any grant gives for `permission`, or null when the user has none. */
export function resolveScope(grants: readonly Grant[], permission: string): Scope | null {
  let best = -1;
  for (const g of grants)
    if (g.permission === permission) best = Math.max(best, SCOPES.indexOf(g.scope));
  return best < 0 ? null : (SCOPES[best] ?? null);
}
