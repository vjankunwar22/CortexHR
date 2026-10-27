import { useQuery } from "@tanstack/react-query";
import { useTRPC } from "../trpc";

/** Effective permissions of the signed-in user; `can("org:manage")` drives nav and action buttons. */
export function usePermissions() {
  const trpc = useTRPC();
  const q = useQuery(trpc.v1.authenticated.common.myPermissions.queryOptions());
  const granted = new Set<string>(q.data?.map(p => p.permission));
  return { ...q, can: (permission: string) => granted.has(permission) };
}

export const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong";
