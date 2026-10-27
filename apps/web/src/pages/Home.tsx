import { useQuery } from "@tanstack/react-query";
import { Button } from "@repo/web-ui";
import { useTRPC } from "../trpc";

export function HomePage() {
  const trpc = useTRPC();
  const ping = useQuery(trpc.v1.public.system.ping.queryOptions());

  return (
    <section className="flex flex-col items-start gap-3">
      <h1 className="text-xl font-semibold">API status</h1>
      {ping.isPending && <p className="text-muted">Connecting…</p>}
      {ping.isError && <p className="text-danger">API unreachable: {ping.error.message}</p>}
      {ping.data && <p className="text-success">{ping.data.message}</p>}
      <Button variant="secondary" onClick={() => void ping.refetch()}>
        Ping again
      </Button>
    </section>
  );
}
