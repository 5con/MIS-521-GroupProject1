# Clearlane application guide

This document describes what Clearlane does, how the pieces fit together, how to use it for evaluation or development, and which areas matter most.

## What Clearlane is

Clearlane is a **trust-first freelance marketplace** application: employers post jobs, candidates discover and apply, and an **operator** role can review disputes and tune matching configuration. Matching is **legible**: cosine similarity on OpenAI embeddings (when configured), lexical and structured signals, embedding **clustering** for discovery breadth, optional **LLM fit blending** for personalized candidates, explicit **Why** explanations, and versioned indexing.

**Not production billing:** invoices and upgrades are **evaluation-only stubs**—no real payments.

## Architecture at a glance

| Layer | Location | Role |
|--------|-----------|------|
| Web app | `apps/web` | React + Vite SPA: discovery, employer workspace, ops, settings, billing UI |
| API | `services/api` | FastAPI: auth, jobs, discovery, applications, disputes, ops, billing stubs |
| Data | SQLite (default), optional Postgres/Milvus adapters | Relational core + vector retrieval when configured |

The SPA talks to the API over HTTP (see `apps/web/src/lib/api.ts`). Sessions use cookies / CSRF patterns provided by the API.

## How it works (user-visible flows)

### Roles

- **Candidate** — Browse **Discover**, open jobs, read **Why** panels, apply, file **mismatch/dispute** intakes, manage profile and AI mode in **Settings** (**Generate profile draft** from free text, **Refine with assist** on resume text; OpenAI when configured), see **Applications** (statuses: not applied / applied / denied / accepted / withdrawn) and **Billing** (evaluation stubs).
- **Employer** — **Employer** workspace: natural-language assist to structured job drafts, publish and **queue indexing**, see indexing/version truth, view applicants with **placement** labels (organic vs sponsored), **deterministic fit** plus **AI assist score** (sort/filter only—no auto hire/reject), and **Accept** / **Deny** on applications. In **Settings**, edit **Organization profile** and use **Draft with assist** on hiring notes.
- **Operator** — Same employer routes plus **Ops**: dispute queue, lineage/evidence, **matching config** tunables (lexical/semantic/structured weights, dense toggle, **LLM fit blend weight** `llm_fit_weight`, explanation mode).

Routes are **role-gated** in the UI (`RequireRole` in `apps/web/src/App.tsx`); the API enforces access separately.

### Discovery and trust signals

- **Discover** combines search filters with **retrieval records**: each card shows **blended organic fit** (deterministic + optional LLM assist for signed-in personalized candidates), **placement** (sponsored vs organic), optional **cluster** id, **your application status** when signed in as a candidate, **indexing status**, and an expandable **Why am I seeing this?** section.
- **Deterministic ranker** in `services/api/app/matching.py`: lexical overlap, **cosine similarity** on L2-normalized **OpenAI embeddings** for job text vs profile/query (when `OPENAI_API_KEY` is set and dense is enabled), and structured location/rate signals. Without an API key, semantic contribution is zero and capability copy states that semantic similarity is unavailable server-side.
- **Clustering:** after vectors are stored, **KMeans** (via `scikit-learn` in `services/api/app/domain/services.py`) assigns `embedding_cluster` on ready `job_versions`. Discover results are **interleaved across clusters** after ranking so the feed is not a single tight cluster.
- **LLM fit blend:** for personalized candidates, `services/api/app/services/llm_assist.py` (`merge_discover_llm_fit`) can batch-score jobs; `organic = (1 - llm_fit_weight) * deterministic + llm_fit_weight * llm_fit` (weight in `app_config`, Ops-tunable).
- **Interpretive summary** under Why is **OpenAI-assisted** when `OPENAI_API_KEY` is set (batch **Why** merge). Without a key, a **template** summary is shown (`kind: heuristic`).
- **Vector adapter:** `services/api/app/adapters/demo_vector.py` holds in-memory embeddings and cosine scores; `VECTOR_BACKEND` selects the adapter implementation (Milvus class still delegates to the same cosine path until fully wired).
- **Seeded catalog:** multiple **organizations** publish roles with **intentionally uneven** fit. Extra fixture users exist beyond the home-page quick-pick cards.
- **AI-off** vs **personalized** and **embedding consent** are candidate controls in **Settings**; they change how matching is framed without hiding the catalog.
- **Trust** page and public endpoints (`/public/how-it-works`, `/public/trust-report`) expose the same narrative and aggregate stats the marketing-style copy uses on the home page.

### Employer job lifecycle

1. Draft jobs in the NL → structured composer (**Generate structured draft**). With `OPENAI_API_KEY` set, assist uses **OpenAI** (`gpt-4o-mini` by default) and returns coaching copy plus structured fields; without a key, heuristics fill the form.
2. **Save** / **Create**, then **Publish and queue indexing**.
3. **Indexing truth** shows version alignment (draft vs match version) and retry paths.
4. **Applicants** show a deterministic **fit score** (same lexical + cosine + structured stack) with factor labels, plus optional **AI assist score** and one-line rationale from a batched LLM call (`merge_applicant_ai_fit_batch`), cached on `applications.ai_fit_cache` per job version. Employers sort/filter by ranker or AI score in the UI; **Accept** / **Deny** update application status (`accepted` / `denied`).

### Disputes and ops

Candidates can open **Mismatch** from Discover or job detail. **Ops** lists disputes, shows **correlation**-friendly context JSON, optional **lineage** fetch, and status transitions (e.g. reviewing, resolved). **Matching config** PATCH updates ranker-facing weights, dense toggle, **LLM fit weight**, and explanation mode.

The seed includes **pre-created disputes** (open / reviewing / resolved / escalated) so the trust queue is non-empty on a fresh database. Synthetic `correlationId` values in those rows may show **empty lineage** until a real discover session uses the same correlation id.

### Billing and integrations (stubs)

**Billing** shows plan tier, mock invoices, and mock payment confirmation. **Employers/operators** also see **API keys** and sample **versioned events**—contracts for integrations without live external calls.

## How to use it

### Local run

From the repo root (see root `README.md`):

- `bash scripts/start.sh` — web (e.g. Vite port) + API.
- `bash scripts/test.sh` — automated checks.
- `bash scripts/deploy.sh` — Docker-style deploy.

### Quick sign-in

Seeded users (email / password) are listed in the root `README.md`. The home page **Quick sign-in** panel offers **quick-pick cards** for sample candidates, an employer, and an operator (use manual email entry for other fixture accounts). Default password is set via API env (`DEFAULT_DEMO_PASSWORD`).

**Refreshing the seed:** data is inserted only on an **empty** user table. Delete the SQLite file (or reset Postgres) and restart the API to pick up new fixture changes.

After sign-in, use the top navigation: **Overview**, **Discover**, role-specific entries (**Applications**, **Employer**, **Ops**), **Settings**, **Billing**, **Trust**, **Help** (in-app guide mirroring this document at a high level).

### Configuration

- **Web:** `apps/web/.env.example` — API base URL, etc.
- **API:** `services/api/.env.example` — database, vector backend, default auth password, optional **`OPENAI_API_KEY`**, **`OPENAI_MODEL`**, **`OPENAI_EMBEDDING_MODEL`** for embeddings, assist, Why, and fit blending.
- **Docker:** `docker-compose.yml` passes `OPENAI_API_KEY` and `OPENAI_MODEL` from the host environment into the API container when set.

## Important parts of the codebase

| Area | Why it matters |
|------|----------------|
| `apps/web/src/App.tsx` | All main routes, pages, and UX for discover / employer / ops / settings / billing |
| `apps/web/src/lib/auth.tsx` | Session query, login/register/logout, CSRF token wiring |
| `apps/web/src/lib/api.ts` | Central `apiFetch` and error handling |
| `services/api/app/main.py` + `app/api/v1/` | HTTP surface: auth, jobs, discover, applications, disputes, ops, billing, public |
| `services/api/app/matching.py` | Retrieval / scoring / “Why” construction; applicant fit for employer views |
| `services/api/app/services/llm_assist.py` | OpenAI JSON assist (jobs, profiles, org copy, batch Why, discover LLM fit, applicant AI fit) with heuristic fallback |
| `services/api/app/services/embeddings.py` | OpenAI embedding batches + cosine helpers |
| `services/api/app/db_schema.py` | SQLite `ALTER TABLE` for new columns on existing dev databases |
| `services/api/app/api/v1/match.py` | Merges LLM Why narratives after `discover_jobs` / job detail |
| `services/api/app/models.py` | Domain entities and relationships |
| `services/api/tests/integration/test_golden_path.py` | End-to-end sanity for the demo path |

For deeper product/architecture context, see `docs/architecture.md` and `docs/prd.md`.

## Summary

Clearlane is a **two-sided marketplace** with **transparent matching** (cosine + clustering + optional LLM blend), **versioned jobs and indexing**, **human recourse** (disputes/ops), and **evaluation monetization** stubs. Use the role-based nav to exercise each lane; treat billing and integrations as **non-production** only.
