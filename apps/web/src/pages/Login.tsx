import { Button, Input } from "@repo/web-ui";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { publicClient, setTokens } from "../lib/auth";
import { errorMessage } from "../lib/permissions";

export function LoginPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(undefined);
    try {
      setTokens(
        await publicClient.v1.public.auth.login.mutate({
          slug: String(f.get("slug")).trim().toLowerCase(),
          email: String(f.get("email")),
          password: String(f.get("password")),
        }),
      );
      await navigate({ to: "/" });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-xl font-semibold">Sign in to CortexHR</h1>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Input label="Company ID" name="slug" required autoComplete="organization" />
        <Input label="Email" name="email" type="email" required autoComplete="username" />
        <Input
          label="Password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
        />
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <p className="text-sm text-muted">
        New company?{" "}
        <Link to="/register" className="text-brand underline">
          Create an account
        </Link>
      </p>
    </main>
  );
}
