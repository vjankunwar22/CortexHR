import type { AppRouter } from "@repo/trpc-types";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { createTRPCContext } from "@trpc/tanstack-react-query";
import superjson from "superjson";
import { API_URL, authFetch } from "./lib/auth";

export const { TRPCProvider, useTRPC } = createTRPCContext<AppRouter>();

export const createTrpcClient = () =>
  createTRPCClient<AppRouter>({
    links: [httpBatchLink({ url: `${API_URL}/trpc`, transformer: superjson, fetch: authFetch })],
  });
