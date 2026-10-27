import { createRootRoute, createRoute, createRouter, Outlet } from "@tanstack/react-router";
import { HomePage } from "./pages/Home";

const rootRoute = createRootRoute({
  component: () => (
    <div className="min-h-screen bg-surface text-ink">
      <header className="border-b border-line px-6 py-3 font-semibold">CortexHR</header>
      <main className="p-6">
        <Outlet />
      </main>
    </div>
  ),
});

const homeRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: HomePage });

export const router = createRouter({ routeTree: rootRoute.addChildren([homeRoute]) });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
