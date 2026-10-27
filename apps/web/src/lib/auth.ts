import { createTRPCClient, httpBatchLink } from "@trpc/client";
import type { AppRouter } from "@repo/trpc-types";
import superjson from "superjson";

export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

type Tokens = { accessToken: string; refreshToken: string };
const KEY = "cortexhr.tokens";

// ponytail: localStorage is readable by any XSS; move the refresh token to an httpOnly cookie in Phase 6 hardening.
export const getTokens = (): Tokens | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as Tokens | null;
  } catch {
    return null;
  }
};
export const setTokens = (t: Tokens) => localStorage.setItem(KEY, JSON.stringify(t));
export const clearTokens = () => localStorage.removeItem(KEY);
export const isSignedIn = () => getTokens() !== null;

/** Unauthenticated client for login/register/refresh. */
export const publicClient = createTRPCClient<AppRouter>({
  links: [httpBatchLink({ url: `${API_URL}/trpc`, transformer: superjson })],
});

let refreshing: Promise<boolean> | null = null;

/** Rotates the refresh token once even when many requests fail together. */
function refreshSession(): Promise<boolean> {
  refreshing ??= (async () => {
    const current = getTokens();
    if (!current) return false;
    try {
      setTokens(
        await publicClient.v1.public.auth.refresh.mutate({ refreshToken: current.refreshToken }),
      );
      return true;
    } catch {
      clearTokens();
      return false;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** fetch that attaches the access token and retries once after refreshing on 401. */
export async function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const send = () => {
    const headers = new Headers(init?.headers);
    const t = getTokens();
    if (t) headers.set("authorization", `Bearer ${t.accessToken}`);
    return fetch(input, { ...init, headers });
  };
  const res = await send();
  if (res.status !== 401 || !getTokens()) return res;
  if (await refreshSession()) return send();
  window.dispatchEvent(new Event("cortexhr:signed-out"));
  return res;
}
