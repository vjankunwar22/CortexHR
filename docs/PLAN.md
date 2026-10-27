# CortexHR: 30-Day Delivery Plan

A multi-tenant HRMS built as a pnpm + Turborepo monorepo on the same stack and conventions as `sis-repo`.

Status: **Phase 0 and Phase 1 done** (see the status notes under each phase). Phase 2 is next. Choices marked **(default)** are my picks.

---

## 1. Stack (mirrors sis-repo)

| Layer         | Choice                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------- |
| Monorepo      | pnpm 10, Turborepo, Node >= 24, TypeScript 5.9 strict                                                |
| API           | Express 5 + tRPC 11, Zod 4                                                                           |
| DB            | PostgreSQL + Prisma 7 (multi-file schema folders, as in `packages/db/prisma/schema/01_identity/...`) |
| Queue / cache | Redis + BullMQ (`apps/worker`)                                                                       |
| Web           | React 19, Vite 7, TanStack Router + Query, Zustand, react-hook-form, Tailwind 4                      |
| Realtime      | Socket.io (notifications, approval updates)                                                          |
| Files         | S3-compatible storage with presigned URLs                                                            |
| Auth          | JWT access + rotating refresh token, bcrypt (same as sis-repo)                                       |
| Logging       | pino via `@repo/lib`                                                                                 |
| Quality       | Vitest, ESLint 9, Prettier, Husky, commitlint (Conventional Commits)                                 |
| Delivery      | Docker stacks (staging/prod), Traefik, GitHub Actions                                                |

Naming: `@app/*` for apps, `@repo/*` for shared packages, `@tool/*` for config.

## 2. Architecture

### 2.1 Shape: modular monolith, not microservices

One deployable API and one worker. Each business domain is a module with a hard boundary. A solo team gets one deploy and one transaction boundary, and a module can be split out later without a rewrite.

```
CortexHR/
  apps/
    api/          Express + tRPC. src/modules/<domain>/{router,service,schema,*.test}.ts
    web/          React SPA (admin, manager and employee self-service in one app, gated by permission)
    worker/       BullMQ processors: payroll run, notifications, reports, scheduled jobs
    proxy/        Traefik config (as sis-repo)
  packages/
    db/           Prisma schema + migrations + tenant-scoped client + seed
    core/         Domain logic with no I/O: payroll calc, leave accrual, date/period math
    trpc-types/   Router types shared with web
    web-ui/       Design system (Tailwind 4 components)
    queue/        Job names, payload schemas (Zod), enqueue helpers
    integrations/ S3, email, push, PDF
    i18n/ logger/ shared/ lib/
  tools/          eslint-config, typescript-config
  docs/
```

Rule: `packages/core` is pure TypeScript (no Prisma, no Express). Payroll and leave maths live there and are unit-tested exhaustively. The API and worker only orchestrate.

### 2.2 Modules (bounded contexts)

`identity` (auth, users, roles), `tenancy`, `org` (company, department, designation, location), `employee`, `attendance`, `leave`, `approvals` (generic workflow engine), `payroll`, `recruitment`, `onboarding`, `performance`, `documents`, `notifications`, `reports`, `audit`, `settings`.

Cross-module calls go through the other module's service interface only, never its tables. Cross-module side effects go through domain events (see 2.5).

### 2.3 Multi-tenancy

- Every tenant-owned table has `tenantId`, with a composite index starting with it.
- Prisma client extension injects `tenantId` into every query from request context, so a forgotten filter cannot leak data.
- **(default)** Postgres Row Level Security as a second guard (`SET LOCAL app.tenant_id` per transaction). Both layers are tested with a cross-tenant leak test in CI.

### 2.4 AuthN / AuthZ

- Access token is short-lived and refresh token is rotating and revocable, stored hashed.
- RBAC is permission-based (`employee.read`, `leave.approve`, `payroll.run`) with a scope: `self | team | department | tenant`. The scope is resolved in one `authorize(ctx, permission, resource)` function used by every tRPC procedure (`procedures.ts` builds `protectedProcedure.meta({ permission })`).
- Sensitive fields (salary, bank, national ID) need an explicit permission. Responses are shaped by a field-level policy, not by ad-hoc `select` calls.
- Rate limiting on auth routes, and account lockout.

### 2.5 Events and background work

- A transactional **outbox** table is written in the same DB transaction as the state change. A worker publishes outbox rows to BullMQ, which gives at-least-once delivery with no lost events.
- Consumers are idempotent (idempotency key per job).
- Examples: `leave.approved` updates the attendance calendar and notifies the employee. `payroll.finalized` generates payslip PDFs and emails them. `employee.joined` starts the onboarding checklist.

### 2.6 Approvals engine (built once, reused)

Configurable multi-step workflow (manager, then HR, then role-based) with delegation and escalation timers. It is used by leave, attendance regularization, expense, offer approval, payroll sign-off and performance calibration. This one component removes about 40% of duplicated module code.

### 2.7 Payroll design (the highest-risk module)

- Money is `Decimal` only, with no floats, and currency is stored per tenant.
- A payroll run is an immutable snapshot: inputs (attendance, leave, salary structure version, adjustments) are frozen and the result is reproducible.
- States are `DRAFT → CALCULATED → APPROVED → FINALIZED → PAID`, and after `FINALIZED` the run is read-only (corrections happen as next-period adjustments).
- Salary structures are versioned with effective dates. Statutory rules (tax slabs, PF-style deductions) are data-driven config per tenant and country pack, not hard-coded.
- The calculation is a pure function in `packages/core`, covered by golden-file tests.

### 2.8 Cross-cutting

- **Audit log:** an append-only record of who, what, when, before and after, for every mutation on sensitive entities.
- **Soft delete + history** on employee records, and **effective-dated** job and compensation changes.
- **Time:** store UTC and render in the tenant timezone. Attendance and leave use tenant-local calendar dates.
- **Validation:** Zod schemas at every boundary and shared between API and web.
- **Errors:** typed error codes mapped to i18n messages.
- **Observability:** pino with request IDs, health and readiness endpoints (as sis-repo's `healthCheckService`), queue monitor, and Sentry-style error tracking **(default: optional)**.
- **Config:** one validated `env.ts` per app.

### 2.9 Quality bar

- Colocated `*.test.ts` for every service. Integration tests run against a real Postgres via Docker.
- Playwright E2E for the critical journeys: login, onboard employee, apply and approve leave, run payroll, download payslip.
- CI gates: lint, typecheck, test, build, and a cross-tenant leak test. Conventional Commits and small PRs.

---

## 3. Phased plan (30 days)

Assumes full-time effort with AI-assisted development. Each phase ends with something demoable and a green CI.

### Phase 0: Foundation (Days 1-2) ✅ done

- Scaffold the monorepo (copy the sis-repo tooling: turbo, tsconfig, eslint, husky, commitlint, Makefile, Docker compose).
- Packages: `db`, `core`, `trpc-types`, `web-ui` (tokens, Button, Input, Table, Modal, Toast), `queue`, `lib`.
- API skeleton: env, tRPC context, `procedures.ts`, health check, pino. Web shell: router, layout, providers. Worker skeleton.
- CI pipeline (GitHub Actions) and staging Docker stack skeleton.
- **Exit:** `pnpm dev` runs api, web and worker. CI is green. A hello-world tRPC call works end to end.

### Phase 1: Platform core (Days 3-7) ✅ done (two items deferred)

- ✅ Tenancy, tenant-scoped client (`forTenant`) and Postgres RLS, cross-tenant leak test.
- ◐ Auth: ✅ register tenant, login, refresh rotation with reuse detection, lockout. ⏭ Password reset and email verify moved to Phase 2 (they need email delivery from Notifications v1).
- ✅ RBAC: roles, permissions, scopes (OWN / TEAM / ALL), permission guard on procedures (`meta.permission`, replaces a standalone `authorize()`), seeded default roles (Super Admin, HR Admin, Manager, Employee).
- ✅ Audit log (append-only) and transactional outbox plus worker publisher.
- ✅ Org structure: company, location, department tree, designation, grade. Reporting lines live on the employee (manager link), with loop detection.
- ✅ **Employee master:** profile, effective-dated job history, emergency contacts, bank account (`employee:write` only), CSV import (all-or-nothing with a dry run), directory (search, filters, paging) and org chart.
- ✅ Web: login, register, app shell with permission-aware nav, employee list and detail, import, org chart, org settings.
- ✅ **Exit:** HR admin can create a tenant, define org structure, import employees. Managers see only their team. Proven by API integration tests and green CI; the web screens were built and compiled but not yet clicked through in a browser.

**Decisions made during Phase 1 (deviations from the plan above)**

- **Folder conventions follow sis-repo:** Prisma schema is a root `schema.prisma` (datasource and generator) plus numbered domain folders (`01_identity`, `02_organization`, `03_platform`, `04_employee`) with one file per model. API modules live in `trpc/routers/v1/{public,authenticated}/<module>/` with `schemas/`, `handlers/`, `procedure/`, and business logic in `services/<area>/*.service.ts`.
- **Three database roles:** the owner (`MIGRATE_DATABASE_URL`) runs migrations, the API connects as `cortexhr_app` (`DATABASE_URL`, bound by RLS), and the worker connects as `cortexhr_worker` (`WORKER_DATABASE_URL`, reads only the outbox across tenants). Superusers bypass RLS, so the app must never connect as the owner.
- **Foreign keys bypass RLS:** every id supplied by a client (department, manager, user...) is looked up through the tenant-scoped client before use.
- **The generated Prisma client is not committed;** CI and fresh clones run `pnpm --filter @repo/db generate`.
- **Handlers return plain data,** not a `{ success, message, data }` envelope.

**Carried forward**

- Password reset and email verification (Phase 2, with notifications).
- Future-dated job changes only take effect once a daily worker job recomputes them (add in Phase 2 with the other scheduled jobs).
- Login rate limiting (Phase 6). Move refresh tokens from `localStorage` to an httpOnly cookie (Phase 6).
- Web app has no automated tests yet; Playwright journeys arrive with the E2E suite.

### Phase 2: Time and approvals (Days 8-13)

- Generic **approvals engine** (steps, delegation, escalation job).
- Leave: types, policies, accrual (pure logic in `core`), carry-forward, balances ledger, apply, approve, cancel, team calendar, holidays.
- Attendance: shifts, rosters, web clock-in/out, manual entry and regularization request, late and overtime rules, daily auto-close job, monthly summary.
- Notifications v1: in-app plus email plus Socket.io push.
- **Exit:** an employee applies for leave, the manager approves it, balance and calendar update, and an email is sent. Attendance summary is accurate for a month.

### Phase 3: Payroll (Days 14-19)

- Salary components, structures (versioned), employee compensation assignment.
- Pay calendar and pay-run lifecycle with the state machine in 2.7.
- Calculation engine in `core`: earnings, deductions, statutory rules, LOP from attendance and leave, arrears, one-off adjustments, loans and advances.
- Approval, finalize, payslip PDF generation (worker), bank export file, payroll register and journal export.
- Employee self-service: payslips and tax summary.
- **Exit:** a full payroll cycle for a test tenant of 200 employees finishes in under 2 minutes, reproduces identical results on rerun, and matches golden-file expectations.

### Phase 4: Talent lifecycle (Days 20-24)

- Recruitment (ATS): job requisitions with approval, openings, candidate pipeline (kanban), interview scheduling and scorecards, offer letter generation, convert candidate to employee.
- Onboarding and offboarding: checklist templates, tasks per owner, document collection, exit clearance, final settlement hook into payroll.
- Performance: goals/OKRs, review cycles, self, manager and peer reviews, rating calibration.
- Documents: S3 storage, presigned upload and download, versioning, expiry reminders, e-acknowledgement of policies.
- **Exit:** the journey from job posting to hired employee to onboarding checklist runs without manual DB work.

### Phase 5: Insights and polish (Days 25-27)

- Dashboards by role (HR: headcount, attrition, leave and attendance trends. Manager: team. Employee: my stuff). Follow sis-repo's PRODUCT.md principles (operational clarity, no decorative metrics).
- Reports engine: saved filters, CSV/XLSX export through a worker job.
- Announcements, org-wide notices, notification preferences.
- i18n pass, accessibility pass, empty and error states, mobile-responsive self-service.
- **Exit:** every role has a useful landing page, and all lists have search, filter and export.

### Phase 6: Hardening and launch (Days 28-30)

- Security: authorization test sweep across every procedure, dependency audit, secrets review, rate limits, CORS and CSP, backup and restore drill.
- Performance: query plans and indexes on hot paths, load test (k6) at 1,000 employees per tenant, N+1 sweep.
- E2E suite complete and run in CI. Seed demo tenant.
- Production Docker stack, Traefik TLS, env promotion, runbook, `README`, API and module docs, an architecture decision record (ADR) per major choice.
- UAT and bug bash, then tag `v1.0.0`.
- **Exit:** deployed to production, runbook written, rollback tested.

---

## 4. Scope control

One month is aggressive for a full HRMS. The plan holds only if scope is protected.

| Tier                   | Contents                                                                 | Rule                           |
| ---------------------- | ------------------------------------------------------------------------ | ------------------------------ |
| **Must** (Phases 0-3)  | Platform, employees, org, RBAC, leave, attendance, payroll, self-service | Never cut                      |
| **Should** (Phase 4)   | Recruitment, onboarding, documents                                       | Cut to the simplest form first |
| **Could** (Phases 4-5) | Performance reviews, advanced dashboards, XLSX reports, peer reviews     | First to drop if slipping      |

- **Checkpoint on Day 13:** if Phase 2 is not done, drop Performance and shrink Recruitment to a basic pipeline.
- **Checkpoint on Day 19:** if payroll is not stable, freeze all new features and spend Phases 4-5 time on it. Payroll correctness beats breadth.
- Days 28-30 are never borrowed for features.

## 5. Top risks

| Risk                            | Mitigation                                                                              |
| ------------------------------- | --------------------------------------------------------------------------------------- |
| Payroll maths wrong             | Pure functions, golden-file tests, immutable runs, parallel check against a spreadsheet |
| Tenant data leak                | Prisma extension plus RLS plus a CI leak test                                           |
| Scope creep                     | Tier table above, written cut rules                                                     |
| Statutory rules vary by country | Data-driven rule packs. Ship one country pack, make the others config                   |
| Single-developer bottleneck     | Small vertical slices, daily deploy to staging, a green main branch                     |

## 6. Decisions I need from you (defaults apply if no answer)

1. **Country and statutory rules for payroll** (default: generic configurable slabs and deductions, no country-specific pack).
2. ~~Single or multi-tenant~~ **Confirmed: multi-tenant** (see 2.3).
3. **Auth hashing** (default: bcrypt, matching sis-repo. argon2id is stronger if you prefer).
4. **Hosting target** (default: the same Docker stack and Traefik as sis-repo).
