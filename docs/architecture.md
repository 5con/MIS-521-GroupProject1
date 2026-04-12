---
stepsCompleted:
  - 1
  - 2
  - 3
  - 4
  - 5
  - 6
  - 7
  - 8
workflowType: 'architecture'
lastStep: 8
status: complete
completedAt: '2026-03-26'
inputDocuments:
  - BMAD-output/planning-artifacts/product-brief-BMAD-2026-03-25.md
  - BMAD-output/planning-artifacts/prd.md
  - BMAD-output/planning-artifacts/ux-design-specification.md
  - BMAD-output/planning-artifacts/ux-design-directions.html
  - BMAD-output/brainstorming/brainstorming-session-2026-03-25.md
  - BMAD-output/excalidraw-diagrams/dataflow-2026-03-25.excalidraw
project_name: 'Clearlane'
user_name: 'Connor'
date: '2026-03-26'
architectureWorkflowInitializedAt: '2026-03-26'
note: 'Input scope = planning artifacts dated 2026-03-25 plus this document initialized 2026-03-26. No separate *2026-03-26* source files found in repo.'
---

# Architecture Decision Document

_This document builds collaboratively through step-by-step discovery. Sections are appended as we work through each architectural decision together._

## Project Context Analysis

### Requirements Overview

**Functional Requirements**

The PRD defines **51 FRs (FR1–FR51)**. Architecturally they imply:

- **Identity & tenancy:** Candidates, employers, orgs, agencies (posting-on-behalf), operator RBAC with constrained visibility (FR1–FR5, FR45).
- **Profiles & consent:** Résumé/materials, embedding consent, **AI-off** while preserving browse/apply, withdraw/delete with retention rules (FR6–FR10).
- **Job lifecycle & search index coupling:** NL→structured authoring, **material** edits → **version** identifier, visible **indexing/reindex** states (FR11–FR16).
- **Dual-rail retrieval:** Browse, personalized retrieval, **non-personalized** path when AI-off, **multi-signal fusion**, explicit **paid/boost vs organic** labeling (FR17–FR21).
- **Applications & pipeline:** Apply, employer views with placement labels, optional pipeline stages and structured evaluation (FR22–FR25).
- **Transparency:** Short Why, progressive disclosure, degraded behavior, grounded vs interpretive distinction (FR26–FR29).
- **AI-assisted authoring:** Employer and candidate assists under editability/consent rules (FR30–FR31).
- **Trust & operations:** Disputes/mismatch, operator review, **config tunables** without full redeploy, **lineage** for investigation, **audit events** for material matching/explanation config (FR32–FR36).
- **Monetization (demo):** Tiers gating assist/workflow/rec UX **without** fake payment success (FR37–FR38).
- **Public & integrity:** “How it works,” ingest/syndication gates (FR39–FR40).
- **Integrations & data rights:** Versioned events/API, policy exports (FR41–FR42), notifications (FR43–FR44).
- **Extended:** Employer-side explanation within privacy limits, material-change communication, saved search/alerts, goodwill routing, **correlation id** through investigations, abuse/rate limits (FR46–FR51).

No separate **epics/stories** file was in `inputDocuments`; traceability stays at **FR** level until a backlog is attached.

**Non-Functional Requirements**

- **Performance (P1–P6):** Golden-path responsiveness, retrieval SLOs + **fast degraded** path, indexing staleness bounds, Core Web Vitals intent, config propagation budget, demo concurrency validation.
- **Security (S1–S6):** CSRF/XSS-safe patterns, TLS + at-rest policy, RBAC, gated lineage/audit views, **no** real cardholder scope in demo while keeping session hygiene.
- **Privacy (PR1):** Retention/dispute-export alignment with policy (periods TBD).
- **Reliability (R1–R3):** Honest degradation, correlation coverage on golden path, canary/regression gates.
- **Accessibility (A1–A2):** WCAG **2.1 AA** intent on primary flows; Why/dispute/degraded not color-only.
- **Integration (I1–I2):** Versioned contracts; syndication abuse limits.
- **Scalability (SC1):** Partition-friendly boundaries (org/job keys TBD) without redoing dual-rail or versioning concepts.

**Scale & Complexity**

- **Primary domain:** Full-stack **web application** (SPA-class client, APIs, retrieval/indexing subsystem, operator surfaces).
- **Complexity level:** **High** (PRD: general domain, high product complexity, greenfield).
- **Estimated architectural component families (initial):** client app + API/BFF; **relational** core; **vector** index + sync/reindex workers; **ranking/fusion** service; **LLM/embedding gateway** with routing/logging; **search/directory** dual paths; **notifications**; **operator/admin** console; **audit/lineage** store or event stream; **feature/config** layer; **integration** façade (stub/demo). Count is **on the order of 8–12** deployable boundaries—not all built in Phase 1, but the **contracts** should allow them to split later.

### Technical Constraints & Dependencies

- **Stack signals from inputs:** **SQL** + **Milvus** (or equivalent vector DB), **hybrid** dense + lexical (e.g. BM25-class), **OpenRouter**-style multi-provider LLM routing with **logged** model/template/version; Python-friendly workers are a **stated** direction in brainstorming, not locked in PRD as the only option.
- **Demo scope:** End-to-end **golden path** with **no live payment processing**; paywall as **UX/feature** only.
- **Compliance posture:** Assist-not-decide, labor-adjacency, data rights/erasure across **SQL + vectors + logs** — detailed rules **TBD** with counsel; architecture must not foreclose audit/export and hold paths.
- **UX/DX:** React-first **Radix + Tailwind (shadcn pattern)** per UX spec; table layer (TanStack vs MUI Data Grid) **spike** for employer pipeline; **single disclosure primitive** and **CapabilityContext** across Why/banners.

### Cross-Cutting Concerns Identified

1. **Lineage & correlation:** Single id from user action through ranker/vector/operator tooling (FR50, PRD observability).
2. **Versioned job/profile snapshots:** `job_version` (or equivalent) joins listings, Why, metrics, disputes, API payloads.
3. **Dual-rail + consent:** Same catalog semantics for personalized vs **AI-off**; policy-disclosed platform safety may still run.
4. **Config vs code:** Fusion weights, flags, thresholds, copy variants, canary routing — operator-tunable with **audit** on material user-visible changes.
5. **Boost vs merit:** Labeled placement as a **separate channel** in data model, APIs, analytics, and UX chips.
6. **Degraded operation:** Explicit **capability tier** to clients; no fabricated grounded Why when signals are missing.
7. **Multi-party provenance:** Agency posting-on-behalf, org RBAC, operator vs tenant data boundaries.
8. **Erasure & retention:** Tombstones, redaction, legal hold vs user deletion promises.
9. **Observability & quality:** Traces UI→ranker→vector; embedder/ranker canaries; cost split vector vs LLM.
10. **Accessibility & responsive:** Mobile-first candidate flows; employer density; WCAG AA on customer paths.

### Party Mode Review (2026-03-26)

**Phase discipline:** Component boundaries above should be tagged in later architecture steps as **Phase-1 runtime**, **stub/demo**, or **specified-not-built** so scope matches the PRD golden path (Jordan + Morgan + minimal Riley + public “how it works”).

**Reindex & ownership:** Treat **indexing/reindex as a versioned state machine** owned by explicit services/workers; avoid implicit eventual consistency without user-visible states.

**Deployable separation (intent):** Favor separating **web/API**, **retrieval/fusion**, **indexing/async workers**, and **LLM/embedding gateway** interfaces even in early demos—reduces agent conflicts when tuning lineage and degraded modes.

**Multi-tenant & safety:** Vector keys, retrieval filters, audit exports, and operator lineage views require **hard org/candidate scoping**; dispute evidence paths default to **tenant-bounded** views with break-glass logging if ever crossed.

**Erasure & async work:** Account deletion and vector tombstoning imply **queued work and completion semantics**, not a single synchronous delete—architecture must support **provable non-use** of erased subjects in others’ retrieval (per policy).

**Billing boundary:** Monetization is **tier/UX-gated** in demo; **no** partial payment rails—billing module absent or explicitly disabled, not simulated success.

**Test / quality posture:** Retrieval and **CapabilityContext** mapping warrant **contract tests**; operator **lineage** UI needs **fixture vs live** modes (per UX spec) to avoid false “full transparency” claims in demos.

## Starter Template Evaluation

### Primary Technology Domain

**Full-stack web application** with a **browser-first SPA** (React + TypeScript) per PRD/UX, plus **separate** backend services for **SQL**, **vector retrieval**, **workers/reindex**, and **LLM/embedding** routing (split boundaries per Project Context Analysis).

### Starter Options Considered

- **shadcn/ui + Vite (official CLI)** — `npx shadcn@latest init -t vite` scaffolds Vite, React, TypeScript, Tailwind (**v4** via `@tailwindcss/vite`), and shadcn component paths; aligns with UX **Radix + Tailwind + shadcn** direction. *(Verified against [shadcn/ui — Vite installation](https://ui.shadcn.com/docs/installation/vite), March 2026.)*
- **Vite-only** — `npm create vite@latest <name> -- --template react-ts` then add Tailwind + `npx shadcn@latest init`; same outcome, more manual steps. `create-vite` current major per npm: **9.x** (`npm create vite@latest`).
- **Next.js / T3** — useful when **SSR/SEO** for public jobs becomes priority; **not** the default for Phase 1 **SPA** demo in PRD/UX.

**Backend / ML path:** Init **outside** this starter (e.g. Python API + worker service) in the **next** implementation story so retrieval and web stay separable.

### Selected Starter: shadcn/ui CLI (`-t vite`)

**Rationale:** Matches locked-in UX (**shadcn + Radix + Tailwind**), stays **SPA**, keeps **token/chip/component** workflow from the UX spec, and is **maintained** with current **Tailwind v4 + Vite** wiring on the official doc.

**Initialization command(s):**

```bash
npx shadcn@latest init -t vite
```

Follow CLI prompts (project name, base color, etc.). Alternative explicit Vite-first path if you prefer naming the folder yourself:

```bash
npm create vite@latest bmad-web -- --template react-ts
cd bmad-web
npm install
npm install tailwindcss @tailwindcss/vite
```

Then apply Tailwind + `tsconfig` path aliases per [shadcn Vite — Existing Project](https://ui.shadcn.com/docs/installation/vite) and run `npx shadcn@latest init`.

**Architectural decisions provided by starter**

| Area | Provided by starter |
|------|---------------------|
| **Language & runtime** | TypeScript + React + Vite + `@vitejs/plugin-react` |
| **Styling** | **Tailwind CSS v4** (`@tailwindcss/vite`), design-token-friendly utility workflow |
| **UI primitives** | **shadcn/ui** (Radix-based) — `components/ui/*`, CVA patterns |
| **Build / dev** | Vite HMR, `vite build` production bundles |
| **Structure** | `src/` app tree, `@/*` import alias (per doc) |
| **Testing** | **Not** included by default — add **Vitest + React Testing Library** early for `CapabilityContext` / Why-panel mappers (UX contract tests). |
| **Lint/format** | Depends on CLI preset; align team **ESLint + Prettier** in the same epic as init. |

**Note:** Running the init command above should be **implementation epic #1** for the web shell; **backend + Milvus + workers** initialize as separate repos/services in the same phase plan.

**Requirements note:** Vite currently expects **Node 20.19+ or 22.12+** per `create-vite` package guidance — confirm on [vite.dev](https://vitejs.dev/) / npm before CI images freeze.

### Party Mode Review (2026-03-26)

**Next.js / T3:** Deferred until **SEO/public job URLs** or hard **same-site BFF** needs justify SSR + deployment complexity; Phase 1 remains **Vite SPA** per PRD/UX.

**API boundary:** Plan **single API origin** early (Vite **dev proxy** + **gateway** in prod) so the SPA does not accumulate ad hoc CORS and split-session bugs.

**Testing cadence:** **Vitest + React Testing Library** is not implied by the shadcn/Vite starter—schedule **immediately after** shell init, before trust-critical mappers (`CapabilityContext`, Why tier mapping).

**Monorepo:** Decide once (e.g. **pnpm workspaces** vs separate repos) when adding the **Python API**; avoid two conflicting workspace stories by defaulting in the first backend story.

**Backend init:** Treat **FastAPI (or equivalent) + worker project** as the **next** implementation story after web shell—unchanged from base evaluation, reinforced here for agent alignment.

## Core Architectural Decisions

### Decision Priority Analysis

**Critical (block implementation without alignment)**

- **Data:** PostgreSQL (SoR) + **Milvus** (vectors) + **Alembic** + **`job_version` with snapshot/hash** + **tenant-scoped Milvus partitions** + **erasure: SQL tombstone then async vector purge**.
- **Auth:** **Cookie sessions** (Postgres-backed) + **CSRF synchronizer token** + **CORS single origin** + **password or magic link (one Phase-1 method; choose at story split)**.
- **API:** **REST /v1** + **OpenAPI** + **correlation_id** + **capability/degraded DTOs** + **idempotency** on golden-path mutations.
- **Frontend–API boundary:** **Vite dev proxy** + **one production API origin**; **TanStack Query** + **RR7** + **URL state for filters**.

**Important (shape architecture)**

- Lexical **v1** = **Postgres FTS** until a dedicated search engine is justified; marketing claims match behavior.
- **Rate limits** (auth, dispute, embed/reindex) without Redis initially.
- **Break-glass** operator access: **audit + counsel-aligned retention**.

**Deferred**

- **Next.js/SSR** until SEO/public job URLs drive it.
- **Redis** for sessions/cache (revisit with load).
- **Dedicated BM25/search appliance** (e.g. OpenSearch/Meilisearch) post-demo if FTS hits limits.
- **SSE/WebSocket** live updates for reindex/dispute.
- **Hard cloud pin** — **portable containers**; Fly/Railway/Render-class for demo.

### Data Architecture

| Decision | Choice | Rationale |
|----------|--------|-----------|
| System of record | **PostgreSQL** | Relational integrity for jobs, orgs, applications, consent, audit refs; JSONB for NL→structured snapshots. |
| Vector store | **Milvus** (primary) | PRD/brief alignment; partitioned by **tenant/org**. **pgvector** only as **time-boxed spike** with explicit **migration plan**—not default. |
| Migrations | **Alembic** | Python API ecosystem; same tool for schema + data backfills. |
| Validation | **Pydantic v2** (API), **Zod** (client) | Dual validation; optional OpenAPI→Zod codegen later. |
| Lexical rail v1 | **PostgreSQL `tsvector` / FTS** | Ships hybrid story early; **BM25-class** copy only if implementation matches. |
| Caching | **None (demo)** | **Redis deferred**; use **API/DB-backed rate limits** and simple server-side throttles. |
| `job_version` | **Monotonic version + snapshot payload or hash** | Why/disputes/analytics join key per FR13–FR14. |
| Erasure | **Postgres tombstone first; Milvus delete async** | Honest eventual consistency; policy text must match. |

### Authentication & Security

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Browser auth | **HttpOnly `Secure` `SameSite=Lax` session cookie** | PRD CSRF posture; avoid JWT-in-localStorage for SPA. |
| Session store | **PostgreSQL** | Redis deferred; rows with **expiry**, **idle timeout**, **session rotation** on privilege elevation / sensitive ops. |
| CSRF | **Synchronizer token** (bootstrap + `X-CSRF-Token` on mutating calls) | Cookie session + JSON API standard pattern. |
| Password hashing | **Argon2id** | Modern default. |
| CORS | **Single `WEB_ORIGIN`** with credentials | No wildcard credentialed CORS. |
| Phase-1 login | **One of** email+password **or** magic link | **Pick one** in first auth epic—do not ship both simultaneously. |
| Integrations (stub) | **Org-scoped API keys**, **hashed at rest**, **prefix-only** display | FR41 direction without conflating with browser sessions. |
| Abuse | **Rate limit** login, dispute, embed/reindex — **per IP + per account** | Protects cost + support load without Redis. |
| Operator elevation | **Break-glass** + **immutable audit** (actor, scope, duration); retention **with counsel** | Claire/Alex Party requirements. |

### API & Communication Patterns

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Style | **REST + JSON** | Versioned resources; GraphQL deferred. |
| Spec | **OpenAPI 3.1** | Contract + future codegen; `/docs` dev or gated. |
| Versioning | **URL path `/v1`** | Breaking → `/v2` + migration notes (I1). |
| Errors | **Stable envelope** + **`correlation_id`**; no stack traces to client | FR50 / observability. |
| Capability | **Explicit DTO** on match/Why (`personalization_mode`, `degraded_tier`, path hints) | Feeds **HonestyBanner** / reduced Why. |
| Idempotency | **`Idempotency-Key`** on publish, apply, dispute submit, reindex | Prevents duplicate side effects. |
| Async | **Worker queue** — Phase 1 **Postgres outbox / `SKIP LOCKED`** acceptable | Reindex + embedding jobs; Redis streams later. |
| Realtime | **Poll-first** | Matches UX demo; SSE/WS later. |
| Inter-service | **mTLS or shared secret** prod; dev relaxed | Workers ↔ API ↔ Milvus boundaries. |

### Frontend Architecture

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Routing | **React Router v7** | Deep links; optional **TanStack Router** if typed search params become worth it. |
| Server state | **TanStack Query** + polling for indexing/dispute | Aligns with UX honesty surfaces. |
| Trust surfaces | **React context** for `CapabilityContext` + **`correlation_id` in `sessionStorage` (and/or route state)** | Mismatch prefill survives refresh (Party). |
| URL | **`URLSearchParams` canonical** for discovery filters | Shareable/deeplink (Sally Party). |
| Forms | **React Hook Form** + **Zod** | NL→structured, apply, dispute. |
| Material edits | **`job_version` / reindex** driven by **publish or explicit save** — not per-keystroke | Avoids reindex storms. |
| Tables | **TanStack Table** default | MUI Data Grid only if virtualization proven. |
| Code split | **`React.lazy` by route** | Loaders must not imply **personalized** Why when **degraded**. |
| Optional client store | **Zustand** only if context grows unwieldy | |
| Tests | **Vitest + RTL** (mappers); **Playwright** golden paths (dock×banner) | Per UX / starter notes. |

### Infrastructure & Deployment

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Local | **Docker Compose**: Postgres, Milvus (+ deps per upstream doc), API, worker, **Mailpit/Mailhog** optional | One-command dev. |
| Packaging | **Containers** for API/worker; **static** SPA **+ CDN or nginx** | Stateless horizontal API. |
| Config | **12-factor** env vars | Secrets outside repo. |
| CI | **Lint, types, unit tests, Alembic migrate check** | Optional OpenAPI breaking diff. |
| Hosting | **Portable** — demo on **Fly.io / Railway / Render**-class; enterprise path **ECS/K8s + RDS** later | No lock-in in arch doc. |
| Observability | **Structured JSON logs** with **`correlation_id`**; **OpenTelemetry** traces when adopted | PRD UI→ranker→vector story. |
| Migrations | **Gate deploys** on migration success | |

### Decision Impact Analysis

**Implementation sequence (suggested)**

1. Monorepo/workspace decision + Vite shell + proxy to API.  
2. Postgres + Alembic + session + CSRF bootstrap.  
3. Core domain tables + `job_version` + indexing state machine.  
4. API `/v1` + OpenAPI + correlation middleware.  
5. Worker + Milvus embed pipeline + outbox.  
6. Hybrid retrieval service (dense + FTS v1) + capability DTO.  
7. SPA screens: composer → indexing → Why → apply → dispute → operator lineage stub.

**Cross-component dependencies**

- **`job_version`** threads through SQL, Milvus metadata, API responses, Why, disputes.  
- **`correlation_id`** threads through logs, API errors, operator console.  
- **Session + CSRF** must be wired before any employer publish path.  
- **Milvus partition key** must match **org/tenant** model in SQL or lookups become unsafe.

### Party Mode Reviews (step 4)

- **Data (2026-03-26):** Milvus vs pgvector discipline; FTS v1 vs “BM25-class” honesty; tombstone+async vector purge; tenant partitions; snapshot/hash for version.  
- **Auth (2026-03-26):** CSRF pattern locking; session rotation; rate limits; break-glass audit; counsel retention.  
- **Frontend (2026-03-26):** `correlation_id` persistence beyond context; URL-canonical filters; honest lazy loading; publish-driven reindex; TanStack Table bias.

## Implementation Patterns & Consistency Rules

### Pattern Categories Defined

**Conflict hot-spots:** JSON casing ↔ Python models; DB `snake_case` vs TS `camelCase`; query param casing vs hand-rolled fetch; success envelope shape drift; `job_version` naming; Milvus layout; outbox payloads; loading vs **degraded** semantics; test folder sprawl.

### Naming Patterns

**Database (PostgreSQL)**  
- Tables: **plural `snake_case`**: `job_postings`, `organizations`, `embedding_jobs`.  
- Columns: **`snake_case`**. PK: `id` (UUID). FKs: `{table_singular}_id` (e.g. `organization_id`).  
- Indexes: `idx_{table}_{columns}`.  
- Enums: **one strategy** (native ENUM vs `text` + check)—document in `migrations/README`.

**REST API**  
- Paths: **plural** nouns, **`/v1/...`**. Sub-resources: `/v1/jobs/{jobId}/applications`.  
- Path params: **`{jobId}`** (UUID string) in OpenAPI.  
- **Query strings:** **`snake_case`** *only if* the web app uses a **generated OpenAPI client** (e.g. `openapi-typescript`) so params stay typed and consistent; **otherwise use `camelCase` query params.** Record which branch the repo uses in the **first API epic**—no ad-hoc mixes.  
- Headers: **`X-CSRF-Token`**, `X-Correlation-Id`, `Idempotency-Key`.

**JSON payloads (body)**  
- **camelCase** in all request/response bodies. FastAPI/Pydantic: **`serialization_alias` / `alias_generator`**; internal Python remains **snake_case**.

**Frontend code**  
- Components: **PascalCase**; files **`kebab-case.tsx`** (e.g. `job-card.tsx` → `JobCard`).  
- Hooks: `useThing`. Routes: kebab segments (`/discover`, `/jobs/:jobId`).

**Milvus**  
- Collection per environment; **partition** = policy key (e.g. `organization_id`); meta includes **`job_id`**, **`job_version`**, **`organization_id`**.

### Structure Patterns

**Backend layout**  
- `app/api/`, `app/domain/`, `app/workers/`, `app/adapters/{postgres,milvus,openrouter}`.  
- **Tests:** **`tests/unit/`** and **`tests/integration/`** only—no third layout.

**Web layout**  
- `src/features/{discover,employer,ops}/`, `src/components/ui/`, `src/lib/`, `src/routes/`.  
- **Unit tests:** **`*.test.ts` colocated** with small mappers/pure utils only.  
- **E2E:** **`e2e/`** (Playwright)—not mixed under `features/`.

### Format Patterns

**Success JSON**  
- **Always** `{ "data": … }` for **2xx** JSON (including **single resource**), except **204 No Content**. Lists may add `{ "data": [...], "meta": { ... } }` later without changing the top-level rule.

**Errors**  
- `{ "error": { "code", "message", "details"?, "correlationId" } }` — **no** stack traces, no raw SQL.

**Dates**  
- **ISO-8601 UTC** strings in JSON.

**Capability block**  
- Named **`capability`** on match/Why/listings; fields **fixed in OpenAPI**—no parallel `flags.degraded` blobs.

### Communication Patterns

**Outbox**  
- `outbox_messages`: `id`, `type` (**`domain.action`**, e.g. `reindex.job`), `payload` JSONB, `created_at`, `processed_at`. Consumers **idempotent**.

**Logging**  
- Structured JSON: `level`, `msg`, `correlation_id`, `trace_id?`, `organization_id?`, `job_id?`, `job_version?`. **No PII** at info.

**TanStack Query**  
- Keys as tuples: `['jobs', orgId, filters]`; invalidate on publish → indexing **ready**.

### Process Patterns

**Degraded / loading**  
- **No** “full Why” skeleton when `capability.degradedTier` implies reduced signals.

**Mutations**  
- **CSRF** + **`Idempotency-Key`** where required; retries only safe on idempotent failures.

**`job_version`**  
- **Required** on posting-shaped match/Why; bump only on **material** fields (canonical list in domain doc).

### Enforcement Guidelines

**All AI agents MUST**  
- Land **OpenAPI path + schema in the same PR** as any new/changed HTTP route; **CI may run `openapi-diff`.**  
- Propagate **`correlation_id`** through API → workers.  
- Avoid **second vector namespace** without **tenant partition** policy.  
- **Never** return grounded Why unsupported by `capability`.  
- Ship **Alembic** migration with every schema change.

**Verification**  
- Contract tests for **capability** mapper; Playwright golden path when CI available.

### Party Mode Review (step 5 — 2026-03-26)

- **Query params:** snake only with **generated client**; else camel; **record choice** in first API epic.  
- **Success body:** **`{ "data" }` for all** JSON successes (non-204).  
- **OpenAPI:** **same PR** as route changes; optional **`openapi-diff`** in CI.  
- **Tests:** backend `tests/unit` + `tests/integration`; web colocate small tests; **Playwright** in `e2e/`.

### Examples

**Good:** `GET /v1/jobs/{jobId}` → `{ "data": { "id", "title", "jobVersion", "indexing": { "status" }, "capability": { … } } }`  
**Anti-pattern:** Sometimes bare `{ id, ... }`, sometimes `{ data: … }` for the same resource type. Mixed query casing without codegen. Global Milvus collection without org partition.

## Project Structure & Boundaries

### Complete project directory structure

Monorepo (**pnpm** workspace or equivalent): **`apps/web`** + **`services/api`**. **Worker** = second process **same codebase** (`python -m app.workers.run`); **one Docker image**, compose switches `command`.

Use a **neutral repo root folder name** (e.g. **`platform/`**) so it does not collide with BMAD method planning artifacts; web package may still be named **`bmad-web`**.

```text
platform/                          # repo root (example name)
├── README.md
├── .gitignore
├── docker-compose.yml               # postgres, milvus (+ deps), api, worker commands, optional mailpit
├── pnpm-workspace.yaml
├── package.json                     # optional root orchestration scripts
├── .github/workflows/ci.yml         # web + api + optional openapi snapshot diff
├── apps/
│   └── web/
│       ├── package.json
│       ├── .env.example
│       ├── vite.config.ts           # dev proxy → API (single origin story)
│       ├── tsconfig.json
│       ├── components.json
│       ├── index.html
│       ├── public/
│       ├── e2e/
│       │   └── golden-path.spec.ts
│       └── src/
│           ├── main.tsx
│           ├── routes/
│           ├── lib/
│           │   ├── api-client.ts      # fetch + CSRF + Idempotency-Key helpers
│           │   ├── openapi-types.ts   # generated from /openapi.json in dev/CI
│           │   └── capability-mapper.ts
│           ├── components/ui/
│           └── features/
│               ├── discover/
│               ├── employer/
│               └── ops/
└── services/
    └── api/
        ├── Dockerfile               # ENTRYPOINT/CMD: api | worker (compose sets)
        ├── pyproject.toml
        ├── alembic.ini
        ├── .env.example
        ├── alembic/versions/
        ├── tests/
        │   ├── unit/
        │   └── integration/
        └── app/
            ├── main.py              # FastAPI; GET /openapi.json (SSOT)
            ├── config.py
            ├── api/
            │   ├── deps.py
            │   └── v1/
            │       ├── router.py
            │       ├── jobs.py
            │       ├── applications.py
            │       ├── match.py
            │       ├── disputes.py
            │       └── health.py
            ├── domain/
            ├── adapters/
            │   ├── postgres/
            │   ├── milvus/
            │   └── openrouter/
            ├── workers/
            │   ├── run.py
            │   ├── outbox_consumer.py
            │   ├── embed_jobs.py
            │   └── reindex.py
            └── middleware/
                └── correlation_id.py
```

**OpenAPI:** **No** hand-maintained `openapi.yaml` as truth. **FastAPI `/openapi.json` is SSOT.** CI may export `contracts/openapi.json` (generated only) for **`openapi-diff`** / **`openapi-typescript`**. Optional later: `packages/openapi-types` published in CI.

### Architectural boundaries

**API boundaries**  
- Public `…/v1/*`; browser **cookie + CSRF**; integrations **API keys** (stub). Workers use **adapters** only—**no** HTTP shortcuts that bypass domain rules.

**Web boundaries**  
- Features do not import sibling feature internals; shared **`lib/api-client`** + **`capability-mapper`** only.

**Service boundaries**  
- Indexing transitions in **domain** + Postgres; vectors updated **only** via domain-facing worker paths.

**Data boundaries**  
- Postgres SoR; Milvus partitioned by **`organization_id`**; erasure = SQL tombstone + async `purge.vectors`.

### Requirements → structure mapping

| FR cluster | Location |
|------------|----------|
| FR1–FR5 | `app/domain/accounts`, `app/api/v1/auth`, `app/api/v1/orgs`; web layout/route guards |
| FR6–FR10 | `domain/candidates`, `api/v1/me`, `web/features/discover` + settings |
| FR11–FR16 | `domain/jobs`, `domain/indexing`, `workers/reindex`, `web/features/employer` |
| FR17–FR21 | `domain/matching`, `adapters/milvus`, `api/v1/match`, `web/features/discover` |
| FR22–FR25 | `domain/applications`, `api/v1/applications`, `web/features/employer` |
| FR26–FR29 | capability on `api/v1/match`, Why UI in `discover` |
| FR30–FR31 | `adapters/openrouter`, `api/v1/assist`, employer composer |
| FR32–FR36 | `domain/disputes`, `api/v1/disputes`, `api/v1/operator`, `web/features/ops` |
| FR37–FR38 | `domain/config` / billing stub |
| FR39–FR40 | static public pages + `api/v1/public` |
| FR41–FR42 | `api/v1/integrations` stub, `domain/exports` |

### Integration & workflow

- **Dev:** compose **Postgres + Milvus** → API + worker (same image, two services) → `pnpm dev` in `apps/web` (proxy).  
- **Types:** `openapi-typescript` (or equivalent) against **running API or CI-exported** `openapi.json`.  
- **Deploy:** **`api` + `worker` + static web**; managed DB + Milvus.

### Party Mode Review (step 6 — 2026-03-26)

- **OpenAPI:** SSOT = **`/openapi.json`**; optional committed snapshot **only** if CI-generated.  
- **Docker:** **One image**, `api` vs `worker` **command**.  
- **Naming:** neutral **`platform/`** root example; avoid confusing BMAD planning repo.  
- **Env:** **per-app** `.env.example`; compose **`env_file`** per service.

## Architecture Validation Results

### Coherence validation

**Decision compatibility**  
The stack is internally consistent: **Vite SPA** → **FastAPI** via a **single origin** (proxy/gateway); **cookie sessions + CSRF** match **JSON `{ data }`** + **correlation_id**; **Postgres SoR** + **Milvus** + **worker outbox** matches **reindex state machine** and **tenant partitions**; **OpenAPI SSOT** aligns with **pattern rules** (same PR, optional diff).

**Pattern consistency**  
Naming, `{ data }` envelope, capability DTO, and test-layout rules reinforce the decisions and reduce agent drift.

**Structure alignment**  
The **platform/apps/web + services/api** tree matches boundaries (features vs domain vs adapters vs workers) and the FR→folder map.

### Requirements coverage

**Epics**  
None in `inputDocuments`; coverage traced via **FR clusters** and **golden-path sequence** in Core Decisions.

**Functional (FR1–FR51)**  
All categories have a **primary home** in the structure mapping. **Gap:** canonical **material fields** for `job_version` bump — specify in first jobs epic / ADR.

**Non-functional**  
Security, observability, accessibility, performance (incl. degraded path), and scalability posture are covered at **architecture** level; **numeric SLOs** remain **PRD TBD**—expected.

### Implementation readiness

**Decisions**  
Critical paths documented. **Pin exact container images/digests** for Postgres, Milvus, and Milvus dependencies in **docker-compose** before that compose file is the **shared team entrypoint**.

**Patterns**  
Conflict-prone areas have explicit **MUST** rules.

**Structure**  
Concrete tree and **one-image api/worker** story give a literal target.

**CI expectation**  
PRs that change **OpenAPI `capability`** (or related DTOs) or **`capability-mapper`** must include **updated contract/unit tests** in the same PR.

### Gap analysis

| Priority | Gap | Mitigation |
|----------|-----|------------|
| **Important** | **Phase-1 auth method** (password vs magic link) TBD | First auth story + ADR/addendum. |
| **Important** | **`job_version` material field list** | Domain doc / migrations in first jobs epic. |
| **Important** | **Query param casing branch** (codegen vs camel) | Record when API client lands. |
| **Important** | **Compose image pins** | **Digest-pinned** Postgres + Milvus + deps before shared compose merge. |
| **Nice** | **Tier/demo feature flags** | Single domain module (e.g. `domain/tiers.py` / `domain/demo_flags.py`). |
| **Nice** | **Dedicated lexical/BM25 service** | FTS v1 in Postgres; revisit later. |
| **Nice** | **`contracts/openapi.json` in CI** | If types must build without live API. |
| **Nice** | **Break-glass RACI** | Ops/legal before operator prod. |
| **Nice** | **Follow-up tracking** | Use **issue tracker**; avoid turning **architecture.md** into a task dump—link out from here if needed. |

### Validation issues addressed

No **blocking** contradictions. Gaps are **tracking items**.

### Completeness checklist

- [x] Project context & scale  
- [x] Starters & web stack  
- [x] Core decisions  
- [x] Implementation patterns + Party deltas  
- [x] Project structure + Party deltas  
- [x] FR/NFR at architecture layer  
- [ ] **Early ADRs:** auth method, material fields, compose digests, tier module  
- [ ] **Ops:** break-glass RACI before operator prod  

### Readiness assessment

**Overall:** **READY FOR IMPLEMENTATION** (with tracked follow-ups).

**Implementation gates (must pass before “architecture fully landed” for build):**  
**(1)** **Digest-pinned** `docker-compose` images · **(2)** **Auth method** recorded (ADR) · **(3)** **`job_version` material fields** defined.

**Confidence:** **High** for Phase 1 golden path **once the three gates above** are recorded.

**Strengths:** Join keys (`job_version`, `correlation_id`, `capability`), honest dual-rail + degraded story, agent-oriented patterns (OpenAPI, `{ data }`, Milvus tenancy).

**Future enhancement:** SSR/SEO, Redis, dedicated search, payments, multi-region.

### Party Mode Review (step 7)

- **Pass 1:** Compose pins, tier module owner, CI for capability changes, break-glass RACI as nice-to-have, confidence conditional on early ADRs.  
- **Pass 2:** **Gates** called out for skimmers; **ADRs/** (or `docs/decisions/`) with template in **first scaffold PR**; follow-ups live in **tracker** not endless edits to this doc.  
- **Pass 3:** Further churn on this validation section → **ADR or tracker** only; no additional Party rounds required.

### Implementation handoff

**AI agents:** Obey **decisions + patterns + tree** in this document.

**First implementation PRs (order hint):**

1. `npx shadcn@latest init -t vite` → `apps/web`  
2. **`ADRs/README` + template**  
3. `services/api` + Alembic + **digest-pinned** compose (Postgres + Milvus)  
4. Vite proxy + `/openapi.json` → **`openapi-typescript`** in web.

```bash
npx shadcn@latest init -t vite
```

## Workflow completion

**Architecture workflow** (`create-architecture`) finished **2026-03-26**. This file is the **SSOT** for technical decisions and agent consistency until changed by explicit ADR or superseding doc.
