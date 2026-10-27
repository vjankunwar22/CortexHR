import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import { AppShell } from "./components/AppShell";
import { isSignedIn } from "./lib/auth";
import { EmployeeDetailPage } from "./pages/EmployeeDetail";
import { EmployeesPage } from "./pages/Employees";
import { LoginPage } from "./pages/Login";
import { OrgChartPage } from "./pages/OrgChart";
import { OrgSettingsPage } from "./pages/OrgSettings";
import { RegisterPage } from "./pages/Register";

const rootRoute = createRootRoute({ component: Outlet });

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});
const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/register",
  component: RegisterPage,
});

/** Everything below requires a session; expired access tokens refresh transparently in authFetch. */
const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "app",
  component: AppShell,
  beforeLoad: () => {
    if (!isSignedIn()) throw redirect({ to: "/login" });
  },
});
const indexRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/employees" });
  },
});
const employeesRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/employees",
  component: EmployeesPage,
});
const employeeRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/employees/$id",
  component: EmployeeDetailPage,
});
const orgChartRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/org-chart",
  component: OrgChartPage,
});
const orgRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/org",
  component: OrgSettingsPage,
});

export const router = createRouter({
  routeTree: rootRoute.addChildren([
    loginRoute,
    registerRoute,
    appRoute.addChildren([indexRoute, employeesRoute, employeeRoute, orgChartRoute, orgRoute]),
  ]),
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
