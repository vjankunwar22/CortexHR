import "@repo/web-ui/styles.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { ToastProvider } from "@repo/web-ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { TRPCProvider, createTrpcClient } from "./trpc";
import { router } from "./router";

const queryClient = new QueryClient();
const trpcClient = createTrpcClient();

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </TRPCProvider>
    </QueryClientProvider>
  </StrictMode>,
);
