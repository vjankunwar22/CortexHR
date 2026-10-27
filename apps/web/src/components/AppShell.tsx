import { Button } from "@repo/web-ui";
import { useQueryClient } from "@tanstack/react-query";
import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { clearTokens } from "../lib/auth";
import { usePermissions } from "../lib/permissions";

const link = "rounded-ui px-3 py-1.5 text-sm text-muted hover:text-ink";
const active = { className: "bg-line/60 text-ink" };

export function AppShell() {
  const { can } = usePermissions();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const signOut = () => {
    clearTokens();
    queryClient.clear();
    void navigate({ to: "/login" });
  };
  // authFetch announces a failed refresh; send the user back to login
  useEffect(() => {
    window.addEventListener("cortexhr:signed-out", signOut);
    return () => window.removeEventListener("cortexhr:signed-out", signOut);
  });

  return (
    <div className="min-h-screen bg-surface text-ink">
      <header className="flex items-center gap-4 border-b border-line px-6 py-3">
        <span className="font-semibold">CortexHR</span>
        <nav aria-label="Main" className="flex flex-1 gap-1">
          {can("employee:read") && (
            <>
              <Link to="/employees" className={link} activeProps={active}>
                Employees
              </Link>
              <Link to="/org-chart" className={link} activeProps={active}>
                Org chart
              </Link>
            </>
          )}
          {can("org:read") && (
            <Link to="/org" className={link} activeProps={active}>
              Org settings
            </Link>
          )}
        </nav>
        <Button variant="secondary" onClick={signOut}>
          Sign out
        </Button>
      </header>
      <main className="p-6">
        <Outlet />
      </main>
    </div>
  );
}
