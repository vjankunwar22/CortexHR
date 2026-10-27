import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./server";

const db = { $queryRaw: async () => [{ "?column?": 1 }] } as never;
const app = createApp({ db, jwtSecret: "x".repeat(32) }, { corsOrigin: "http://localhost" });

describe("api", () => {
  it("answers liveness", async () => {
    const res = await request(app).get("/healthz");
    expect(res.status).toBe(200);
  });
  it("answers readiness when db is reachable", async () => {
    expect((await request(app).get("/readyz")).body.status).toBe("ready");
  });
  it("serves the system.ping tRPC query", async () => {
    const res = await request(app).get("/trpc/v1.public.system.ping");
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).toContain("hello world");
  });
});
