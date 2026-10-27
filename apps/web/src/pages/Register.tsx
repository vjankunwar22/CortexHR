import { Button, Input } from "@repo/web-ui";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { publicClient, setTokens } from "../lib/auth";
import { errorMessage } from "../lib/permissions";

export function RegisterPage() {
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
        await publicClient.v1.public.auth.register.mutate({
          tenantName: String(f.get("tenantName")),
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
      <h1 className="text-xl font-semibold">Create your company</h1>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Input label="Company name" name="tenantName" required minLength={2} />
        <Input
          label="Company ID"
          name="slug"
          required
          pattern="[a-z0-9\-]{2,40}"
          title="2-40 lowercase letters, digits or dashes"
        />
        <Input label="Admin email" name="email" type="email" required autoComplete="username" />
        <Input
          label="Password (10+ characters)"
          name="password"
          type="password"
          required
          minLength={10}
          autoComplete="new-password"
        />
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy}>
          {busy ? "Creating…" : "Create company"}
        </Button>
      </form>
      <p className="text-sm text-muted">
        Already registered?{" "}
        <Link to="/login" className="text-brand underline">
          Sign in
        </Link>
      </p>
    </main>
  );
}
