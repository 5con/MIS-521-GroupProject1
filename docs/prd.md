---
stepsCompleted:
  - step-01-init
  - step-02-discovery
  - step-03-success
  - step-04-journeys
  - step-05-domain
  - step-06-innovation
  - step-07-project-type
  - step-08-scoping
  - step-09-functional
  - step-10-nonfunctional
  - step-11-polish
  - step-12-complete
inputDocuments:
  - BMAD-output/planning-artifacts/product-brief-BMAD-2026-03-25.md
  - BMAD-output/brainstorming/brainstorming-session-2026-03-25.md
workflowType: 'prd'
briefCount: 1
researchCount: 0
brainstormingCount: 1
projectDocsCount: 0
classification:
  projectType: web_app
  domain: general
  complexity: high
  projectContext: greenfield
  marketModel: 'Two-sided marketplace: B2B employers (orgs) and B2C freelancers; payments/KYC as subsystem, not primary domain label'
  partyModeNotes: 'User rejected fintech as headline domain—too narrow vs matching/trust/labor story; keep fintech-adjacent risks in compliance/tech sections only.'
---

# Product Requirements Document — Clearlane (2026-03-25)

**Author:** Connor
**Date:** 2026-03-25

## Executive Summary

Clearlane is a **two-sided labor marketplace** (B2B employers / B2C freelancers) where **trust is the wedge**: **legible matching**, **progressive “Why”**, honest **indexing and reindex**, **AI-off** browse/apply, and **operator-visible lineage + config**—not a black-box ranker.

**Matching & recommendations (core story):** The product centers on a **dual-rail retrieval system**. **Personalized** discovery combines **multiple independent signals** (typically **dense/similarity** and **lexical** retrieval) with **configurable fusion**—components stay **separable** so **Why** can point at **real factors** (e.g. field overlap, neighbors, lexical hits) and operators can **tune weights and thresholds** without rewriting core code for many changes. **AI-off** uses a **non-personalized / directory** path on the **same job and consent model**, without inventing a second incompatible catalog. **Material** job (and profile) edits tie to a **versioned job identity** so matches **don’t silently drift** from what was published; **reindex status** is user-visible. **Paid or boosted placement** is **labeled** and **kept orthogonal** to **stated organic** match quality in UX and metrics.

**Classification:** Web application; domain **general** with **high** product complexity; **greenfield** build; payments/treasury treated as **documented subsystems**, not the headline domain (see **Domain-Specific Requirements** + **Project Scoping & Phased Development**).

**Demo posture:** Prove the **golden path** and matching story end-to-end—**no live payment processing**; tiers **unlock assist + workflow depth + better discovery experiences**, not fake “payment success.” **Full** capability map stays in **Product Scope**; phasing is **order**, not deletion from design.

**Inputs:** `BMAD-output/planning-artifacts/product-brief-BMAD-2026-03-25.md`, `BMAD-output/brainstorming/brainstorming-session-2026-03-25.md`.

## Document map

**Traceability (Clearlane):** Success criteria → product scope & vision → user journeys → domain → innovation → web app constraints → scoping (golden path) → **functional requirements (capability contract)** → **non-functional requirements**.

1. **Success criteria** — metrics and guardrails (incl. trust load, indexing honesty).  
2. **Product scope** — full-map capabilities; MVP slice vs growth vs vision.  
3. **Matching & recommendation engine (product overview)** — how dual-rail retrieval, fusion, versions, and Why fit together.  
4. **User journeys** — Jordan / Morgan / Riley / Dana / agency / API (demo monetization = assist + rec UX; **payment posture** cross-ref **Project Scoping**).  
5. **Domain-specific requirements** — user vs operator responsibilities; config vs code.  
6. **Innovation & novel patterns** — legibility, dispute ergonomics, recommendation stack as trust surface.  
7. **Web application specific requirements** — browser, a11y, perf, SEO posture.  
8. **Project scoping & phased development** — golden path, demo integrity.  
9. **Functional requirements** — FR1–FR51.  
10. **Non-functional requirements** — performance, security, privacy, reliability, a11y, integration, scale posture.

## Matching & recommendation engine (product overview)

**Goals:** Candidates see **relevant** jobs with a **short, honest Why**; employers see **index truth** after edits; **paid surfacing** never masquerades as **organic** quality; **AI-off** stays a **credible** lane.

**Dual rail:**  
- **Rail A — Personalized (AI-assisted):** Retrieves candidates/jobs using **fused** signals from **at least two families**: similarity-style retrieval over **approved** representations, and **lexical** retrieval over structured/text fields. **Fusion weights and gates** are **operator-tunable** where product allows.  
- **Rail B — AI-off:** **Non-personalized** retrieval (filters, directory-style browse, lexical/deterministic behavior per policy) **without** user-controlled personalized vectors/LLM assists on that account—**platform safety** may still apply and must stay **policy-disclosed**.

**Versioning & freshness:** **Material** changes to jobs (and similarly governed profile elements) advance a **logical version** joined to **indexing/reindex** state so **“why you saw this”** can align with **which job snapshot** was retrieved.

**Why surface:** Default = **small set of grounded factors**; expand = **progressive disclosure**. **Interpretive** (e.g. LLM) narrative appears **only** when **labeled** and policy allows. **Degraded** modes **reduce** explanation fidelity rather than **invent** false precision.

**Boost & merit:** Any **paid or boosted** surfacing is **explicitly labeled** and **does not** overwrite organic **eligibility** explanations in the same UI patterns.

**Operator loop:** **Disputes** and **incidents** resolve with **typed evidence**, **correlation ids**, and **lineage** (which **retrieval path**, **representation**, **fusion snapshot** conceptually). **Config** changes that affect user-visible matching produce **audit events**; **material** model/schema changes remain **engineering** work.

## Success Criteria

### User Success

**Freelancers (Jordan)**  
- **Legible trust:** Meaningful use of short **“Why”** surfaces (expand-rate baseline → target band) without mistaking UI exposure for fairness proof.  
- **Healthy recourse:** Disputes + mismatch reports per 1k matches tracked; segmented by whether **Why** was shown so experiments stay interpretable.  
- **Credible exit:** Users with **AI-off** remain active on browse/apply (e.g. ≥1 apply or ≥1 publish in rolling 28d — tunable).  
- **Emotional bar:** The **first badly wrong “why”** is a churn-risk event; success includes dignified recovery (clear mismatch path, honest limits).  
- **Qualitative grounding:** Standing **stratified qual cadence** (N samples/week by segment) on dispute-prone flows and **Why** expands — **N TBD** so dashboard metrics don’t crowd out reality.

**Employers (Morgan)**  
- **Speed:** Median time **NL draft → published structured post**.  
- **Index honesty:** After material edits, posts reach **ready** within agreed SLO; failed reindex capped; **job_version** (or equivalent) is the metrics/UX join key — no silent rank changes without acknowledgment.

**Trust / ops (Riley)**  
- **Queue truth:** Queue depth/age vs p50/p95 **time-to-first-meaningful-action** (published when sample allows).  
- **Incidents:** MTTD/MTTR for embedding/index regressions (canaries/drift hooks, not ticket-only detection).

**Cross-cutting**  
- **Boost vs merit:** Verification / opt-in checks **never** read as rank reason in UX; QA that **verified ≠ recommended because verified**.

### Business Success

**Governance**  
- **North star ownership:** Named executive owner + **decision deadline** for the single headline outcome metric — **date TBD by leadership** — so competing “primary” metrics don’t drift in implementation.

**Near term**  
- Stand up **one** headline outcome metric + **guardrails** (disputes, cost of AI, boost/merit separation) with end-to-end instrumentation.  
- Grow **liquidity** in priority corridors without trust load growing linearly with volume (automation + honest capacity signaling).

**Scaling**  
- **GMV / completed engagements** on an agreed **fee trigger**; subscription + **labeled** placement revenue as **orthogonal** lines; trust load scaling **sublinearly** with volume.

### Technical Success

- **Lineage join keys:** API/UX exposes **schema/version** for matches so disputes and analytics align.  
- **Materiality:** Only declared field changes bump **job_version** and trigger reindex SLO metrics.  
- **Observability:** Trace IDs from **UI → ranker → vector store**; cost split: vector/index vs LLM per 1k recs / per 1k NL assists.  
- **Trace retention:** Retention band **TBD**; dispute-path retention must satisfy **user-visible claims** and legal hold policy.  
- **Deletion posture:** Erasure path covers **SQL + vectors + user-visible outcomes** per policy; legal retain set explicit.  
- **Degradation / resilience:** Documented behavior when **Milvus**, **embedding**, or **LLM routing** is impaired (e.g. **BM25-only** or cached tier, graceful **user-visible status**, no silent wrong explanations).  
- **Regression detection:** **Ranking / embedder canary** (golden set or equivalent) with alerting when quality crosses thresholds.

### Measurable Outcomes

| Area | Metric | Role |
|------|--------|------|
| Outcome | Single **north star** (e.g. completed engagements on billing trigger) + trust guardrails | Leadership |
| Leading | Qualified applies free of 7d dispute / shortlist velocity (until outcome data mature) | Product |
| Liquidity | Active structured jobs × match-eligible profiles (consent + AI mode) | Growth |
| Quality | Qualified view → apply → shortlist → outcome funnel | Product |
| Revenue | Success fees; subscription MRR; **labeled** boost separate | Finance |
| Trust load | Disputes + mismatches per 1k matches (Why-shown cohorts) | Trust |
| AI cost | Vector/index vs token $ per 1k recs / assists | Eng |
| Resilience | Time in degraded mode; % traffic on fallback path; incident MTTR (**definitions TBD**) | Eng / SRE |

## Product Scope

### Documentation and build philosophy

- **Full-map PRD:** This document holds the **full product direction**—capabilities, trust posture, monetization ethics, and scale path—so engineering can design **modular, reusable** systems: stable interfaces, feature flags, extension points, and contracts that survive phased delivery.  
- **Phasing ≠ omission:** Later phases define **build and learning order**, not “out of scope.” Capabilities targeted for later remain **specified** at least at **capability + interface** level (inputs/outputs, events, owners); early versions may use minimal UI or manual ops without dropping the design target.  
- **Alignment:** Deep detail also lives in the **product brief** capability map; this PRD stays aligned and implementation-ready.

### MVP — First releasable slice

The **smallest coherent slice** that proves the wedge end-to-end (illustrative—tune to your release plan): employer **NL → structured publish** + candidate **discovery/apply** + **hybrid retrieval** + **grounded Why v1** + **mismatch / dispute intake** to humans + **AI-off** directory path + **minimal audit** + **model/embedder/ranker IDs** on user-visible inference + public **how it works**.  
**Scope rule:** Even work **not** in this first slice remains **described below** so modules and APIs don’t dead-end.

### Growth features (sequenced)

- Dispute **taxonomy** maturity, admin console, cohort escalation; **fairness** monitoring slices + appeals where legal permits.  
- **Employer screening:** assist-only (summarize/sort) until any auto-gate has thresholds + appeals.  
- **Monetization at scale:** success billing, subscriptions with **strict** boost-vs-rank separation.  
- **Verification:** partner-led optional checks; **no** default social scrape as “background check.”  
- Experiments (shadow, interleaving), richer **personalization tiers**, saved searches, alerts, career-path assists (labeled).

### Vision — Full capability map (build target)

**Matching, search & recommendations**  
Hybrid dense + lexical (+ optional sparse/learned) fusion; multi-representation embeddings; cold-start paths; personalization tiers and kill switches; experiment hooks; **For you**, following, saved searches, alerts, similar jobs; non-personalized directory lane.

**Authoring, profiles & structured data**  
NL → structured jobs/profiles; templates; employer voice memory; rich media and parsing; company graph and approvals; localization; **versioned schema** and reindex-all migrations.

**Employer workflow & collaboration**  
Pipeline stages, tags, comments, mentions, stage SLAs; scheduling/video links; structured feedback/rubrics; team roles/permissions; analytics (incl. **boost vs organic** on labeled charts).

**Candidate experience**  
Apply variants, opt-in cover assist, application caps; status, nudges, withdraw + audit; career tools (benchmarking, skill gaps w/ disclosure).

**Trust, transparency & disputes**  
Why panels (grounded vs interpretive layers); dispute taxonomy and evidence packets; human review console; user-facing audit export vs internal forensic mode; model/index changelogs; fairness program (offline eval, slices, appeals, transparency reports where legal allows).

**AI-off & human-only paths**  
Per-account AI-off; org policy for human review before outbound messages/shortlists where required.

**Verification & compliance-facing**  
Partner integrations, consent UX, badges separate from rank; adverse action where required; data subject access/portability/erasure with vector tombstones + log redaction stories.

**Fraud, safety & integrity**  
Job ingest signals separate from candidate rank; Sybil/rate limits; chargeback/off-platform playbooks.

**Monetization & packaging**  
Success fees (**trigger defined**); volume tiers; subscriptions (assists, seats, take rate) **never** sold as better match without separation; labeled sponsored/featured/newsletter; invoicing/tax/currency/payouts.

**Platform, ecosystem & scale**  
Public API and syndication w/ abuse gates; SSO/SCIM/org hierarchy; mobile/PWA; multi-region, residency, DR; observability/cost per tenant.

**Advanced / speculative (flagged)**  
Federated/on-device embeddings SKU; negotiation/contract assist (lawyer-reviewed templates); squad/team contracts; skills-test API marketplace — **phase only when strategy allows**.

## User Journeys

### Demo and monetization posture (applies to all journeys below)

- **Primary goal for this phase:** Demo-quality product that proves **legible matching**, **Why surfaces**, **AI-off**, **indexing honesty**, and **trust/recourse** — not production-scale payments.
- **Paywall (product intent):** Paid tier targets **better recommendations** (where policy allows), **smoother workflows**, and **deeper AI assist** to refine **résumés** (candidates) and **job postings** (employers). **Paid placement and stated match quality stay separated** in UX and narrative.
- **Payment and fee posture (demo vs production):** Defined in **Project Scoping & Phased Development**; journeys assume **no live money movement** unless that section is updated. **Fee rules, triggers, and dispute categories** remain **documented** for modular billing without rewriting journeys.

### Jordan Reyes — Freelancer, happy path

**Opening:** Jordan juggles DMs and job boards; rankings feel opaque and “boosted” can look like merit.

**Rising:** Sign-up, résumé upload, **explicit consent** for embeddings, clarity on **what employers see vs drafts**. **For you** feels specific; **Why** opens to short grounded signals. They **apply**, track status, and can flip **AI-off** for directory-style browse when they want control.

**Climax:** A gig matches real skills; **Why** matches what Jordan would say in an interview — trust lands.

**Failure beats:** If **Why** can’t load or the system is **degraded**, Jordan sees **status + next step** — not a false “because X” explanation. Copy stays non-blaming.

**Resolution:** They stay for **withdraw/delete** credibility, **honest boost labeling**, and recoverable trust after errors.

### Jordan — Edge: wrong explanation, recovery

**Opening:** **Why** cites an overlap that isn’t real (parse drift, bad chunk, index issue).

**Rising:** Expand **Why** → still wrong → **Mismatch / dispute** pre-filled from shown signals → **human** queue. Expectations on **engine vs profile** fix and **honest backlog** posture.

**Climax:** Internal response ties to **logged model/embedder/retrieval** context; user-visible copy stays **grounded** or clearly labeled.

**Failure beats:** If intake is unavailable, Jordan gets a **tracked state** (not silent drop).

**Resolution:** Dignified path even when the system was wrong.

### Morgan Brooks — Employer, happy path

**Opening:** Needs a role filled fast without full-time recruiting.

**Rising:** **NL → structured post** → edits → **publish**; **indexing: queued → ready** (or **failed** with visible retry). Applicants list **labels** paid/surfacing vs organic. **Assist-only** triage; no sneaky auto-reject.

**Climax:** Shortlist quality; **boost ≠ match quality** in UI and language.

**Failure beats:** **Reindex failure** → visible error, retry/support path, policy on whether applicants see stale state **honestly** (no silent rerank).

**Paid angle:** Tier unlocks **faster NL→post iteration**, richer **AI tuning** of the post, and **better discovery/recs** for their roles — explicitly **not** “secret better rank.”

**Resolution:** Trusts **material-edit → reindex** honesty and reuses templates.

### Riley Okafor — Trust / ops

**Opening:** Spike in “wrong Why” or **ingest/syndication** noise after a change or abuse wave.

**Rising:** **Typed disputes**, evidence packets, **internal vs user-visible** boundary; **canary/drift** signals; optional **quarantine** path for suspicious bulk ingest.

**Climax:** Cohort identified; fix is **targeted**; comms proportional.

**Resolution:** Queue metrics stay **honest**.

### Dana Park — Regulator / press / reader

**Opening:** External scrutiny of “AI hiring.”

**Rising:** Public **how it works** vs **in-product** strings (**assist-not-decide**).

**Climax:** Claims match behavior — no “full transparency” overreach.

**Resolution:** Contained reputational risk.

### Agency / third-party poster (when enabled)

**Opening:** Agency posts for clients; needs provenance.

**Rising:** **Posting-on-behalf** on record; audit ties **actor → client org → job_version**; disputes attribute parties correctly.

**Climax:** Same trust bar as direct employers.

**Resolution:** B2B2C without a “trust exception.”

### API / integration consumer

**Opening:** Customer wants jobs/apps events in their stack.

**Rising:** Keys/scopes, **abuse gates**, **schema/version** on payloads/events; **job_version** for joins; syndication failures surface as **gated/delayed** publish when needed.

**Climax:** ATS stays aligned on material changes without forking trust rules.

**Resolution:** Integrations don’t **hide** boost vs merit.

### Journey requirements summary

| Journey | Capabilities implied |
|---------|----------------------|
| Jordan happy | Consent/visibility, hybrid recs, Why v1, apply, AI-off, degraded-Why UX |
| Jordan edge | Dispute/mismatch, lineage, human queue, grounded vs interpretive labeling |
| Morgan | NL→structured, indexing/reindex UX, job_version, labels, failed reindex honesty |
| Riley | Typed disputes, audit boundaries, canary/incident, ingest/syndication abuse (light) |
| Dana | Public + in-product consistency |
| Agency | Provenance, RBAC, audit |
| API | Versioned contracts, webhooks, abuse gates, honesty under sync |
| Cross-cutting | Paywall as **assist + rec UX + workflow** depth; **no live payments** in demo; **fee concepts** documented for later |

## Domain-Specific Requirements

### Compliance & regulatory (posture, not legal advice)

**User-facing commitments (TBD by counsel)**  
- **Privacy / data rights:** Consent for embeddings; access/portability; erasure with **SQL + vector** alignment; retention vs **fraud/legal hold** documented—not buried in engineering-only runbooks.  
- **Labor / fair hiring adjacency:** No implied **auto-reject** without governance; **assist-not-decide** copy matches behavior; verification **≠** rank signal. **Jurisdiction and hiring-law posture: open / TBD** before launch markets; copy reviewed per market.  
- **Payments (design for demo):** **Fee triggers, tiers, and dispute categories** documented for future billing. **Demo: no cardholder data in scope; no live payment processing required.**

**Technical & operator controls (not shown as user “compliance walls”)**  
- **Separation:** Users get **progressive**, **grounded** explanations and honest **degraded** states; **operators** get **dispute queues**, **evidence packets**, **model/embedder/index/version lineage**, and **cohort signals** to see **where pain clusters**—without exposing raw internal forensics to candidates/employers by default.  
- **Config-first operations:** Trust, retrieval, and disclosure **tunables** (weights, thresholds, feature flags, copy variants, **canary** routing, which fields are “material” for reindex, etc.) live in an **admin/config layer** so the team can **iterate without deployments** for many changes.  
- **When code is required:** Structural fixes (schema, **major** ranker/embedder changes, security boundaries, new user-visible contracts) still ship as **normal engineering**—config is not a substitute for **material** product or model changes.

### Technical constraints

- **Security & access:** RBAC for org/agency; **operator** roles separated from **employer/candidate** data views; PII-aware exports and **litigation hold** hooks.  
- **AI operations:** Log **model/provider/version** (and prompt **template id** where used) for **user-visible** and **disputed** outputs; **degraded** modes with **visible** status; **canary** / drift detection for ranker/embedder.  
- **Lineage rule:** No **user-visible** “grounded” claim without a **joinable** internal record (even if the user only sees the **short Why**).  
- **Observability:** Trace IDs **UI → ranker → vector**; retention bands **TBD**; dispute path must support **claims** surfaced to users.  
- **Integrations / vendor:** Model routing (e.g. OpenRouter): **egress allowlisting**, **secrets** handling, **approved providers** list—security review–ready.

### Demo boundary (what we show vs what we fake)

- **Must demonstrate:** Legible **Why**, **mismatch/dispute** intake, **indexing/reindex** honesty, **AI-off** path, **boost vs merit** labeling, and **operator-visible** dispute + lineage **in a demo-friendly console** (or mocked data **clearly labeled** internal-only if needed).  
- **May simulate:** Queue depth, billing **objects**, or rare edge paths **if** labeled as demo fixtures in **internal** docs—not as fake claims in user copy.

### Risk mitigations

- **Over-claiming transparency:** Public “how it works” and product copy stay within **evidenced** surfaces.  
- **Paid vs merit:** **Placement/boost** orthogonal to **stated match quality** in UX and metrics.  
- **Syndication / ingest abuse:** Gates, quarantine, honest delays vs silent index contamination.  
- **Config drift:** Changes that affect user-visible behavior require **audit event** + optional **changelog** surface when **material** (per policy).

## Innovation & Novel Patterns

### Detected innovation areas

1. **Legible matching as the product** — Recommendations are not only “better results” but **inspectable**: short default **Why**, optional depth, **grounded** signals separated from **interpretive** LLM copy where used.  
2. **Recommendation stack as a trust surface** — **Hybrid retrieval + fusion** (vector + lexical ± future sparse/learned signals) is built so components are **separable**, **tunable via config**, and **explainable** at the user boundary (lexical vs semantic vs boosted vs sponsored — within policy). Raw hybrid search is **known art**; the innovation is **productizing** it with **honest failure modes**, **lineage**, and **governance**.  
3. **Multi-representation, lifecycle-aware matching** — Distinct representations (e.g. skills vs narrative vs portfolio-derived text) and **reindex** on **material** edits so ranked objects **don’t silently diverge** from what users saw; innovation is **consistency + disclosure**, not a single “magic score.”  
4. **Dual-rail serving** — One data model supports **personalized** retrieval and **AI-off** **directory/deterministic** queries without forking into two incompatible backends.  
5. **Dual-mode trust** — **AI-assisted** discovery/posting vs **AI-off** lane with honest capability claims (**not** “no algorithms”).  
6. **Monetization ethics in the loop** — Paid tiers emphasize **assist depth**, **workflow ease**, and **surfacing** where policy allows; **stated match quality** and **paid placement** stay **orthogonal** in UX and measurement.  
7. **Dispute ergonomics as IP** — Typed disputes → **evidence packets** → **routing** (profile vs index vs model vs copy) with **internal** **time-to-root-cause** as a core ops KPI—not generic “we have support tickets.”  
8. **Operator velocity without theater** — **Config-first** tuning for retrieval/trust/disclosure; **real** lineage for disputes; **code** for **material** model/schema changes; demo still **shows** trust surfaces credibly.  
9. **Demo-first wedge** — Believable **Why**, disputes, reindex honesty, and **degraded** retrieval **without** live payments; **fee/trigger** concepts stay **documented** for modular billing later.

### Market context & competitive landscape

- Incumbents optimize for **opaque** ranking and **blurred** sponsored/organic boundaries. Differentiation is **legibility + honest economics + recourse** as **first-class UX**, not only policy pages.  
- **Moat** is **join keys + ops/config loop + economics separation**, not **Why panel** chrome—panels are copyable; **evidence plumbing** is harder to replicate.

### Validation approach

- **User research:** Stratified qual on **first wrong Why**, **mismatch** flow, and **paywall** comprehension (assist vs rank).  
- **Willingness-to-pay (smoke):** Paid **assist-only** tier framed **without** implying rank lift; **conjoint** or richer pricing work **later** if smoke validates.  
- **Technical:** **Canary**/golden-set regression on embedder/ranker changes; **cohort** dispute rates pre/post config changes; **internal** time-to-root-cause on typed disputes.  
- **Demo:** Scripted paths prove **grounded Why**, **failed reindex** honesty, **degraded** retrieval, **AI-off** equivalence for core browse/apply, and **operator** lineage view (real or clearly labeled fixture).

### Risk mitigation

- **Innovation / transparency theater:** If **Why** isn’t grounded, **degrade** to status + facets—no fabricated certainty. **Shallow Why** / UI-only panels: mitigated by **joinable lineage**, honest degradation, and **material changelog** when behavior shifts.  
- **“Me-too” hybrid search story:** Acknowledge IR/recsys patterns are **known**; insist on **disclosure + ops + dual-rail + reindex honesty** as the differentiated **system**.  
- **Gaming** transparency: disclose enough to **act** without publishing full exploit-friendly knobs; operator tuning stays **internal**.  
- **Scope creep via “novel” web tech:** **WebAssembly / novel interaction** remains **optional** future surface—not required to validate the wedge.

## Web Application Specific Requirements

### Project-type overview

Clearlane ships as a **browser-first** product (SPA-class) for **employer and candidate** workflows: NL authoring, hybrid **search/recommendations**, **Why** panels, **AI-off** browse, **indexing status**, disputes, and **operator** tooling. **Native apps / CLI** are out of scope unless added later.

### Technical architecture considerations

- **SPA vs MPA:** **SPA** for logged-in **core product** (fast transitions, rich client state for Why/indexing). **MPA or SSR** optional later for **marketing**, **job detail** SEO, and **public “how it works”** if URLs must index well—**demo** can start SPA-only with **hash or client routes** and add SSR when SEO becomes a priority.  
- **Real-time:** **Nice-to-have** for **reindex/queue status** (poll-first acceptable for demo; WebSocket/SSE later for live updates).  
- **APIs:** BFF or direct API from web client per security review; **versioned** JSON for **job_version** / **match schema** joins.

### Browser matrix

- **Demo / v1:** Latest **Chrome**, **Firefox**, **Safari**, **Edge** (current −1 major where reasonable).  
- **No IE / legacy** support.

### Responsive design

- **Mobile-first** layouts for **candidate** flows (apply, Why, directory).  
- **Employer** dashboards **desktop-optimized** with **usable** tablet; complex tables **progressive** (column chooser, horizontal scroll with care).  
- **Touch** targets and **bottom** actions on mobile where primary tasks live.

### Performance targets

- **Core Web Vitals** orientation: **LCP** & **INP** within “good” band on **median** hardware for **home/job detail/apply** (exact budgets **TBD**).  
- **Search/match API:** p95 latency targets **TBD**; **degraded** mode returns **fast** lexical/directory with **visible** banner.  
- **Client:** Code-split by route; avoid blocking **Why** on secondary assets.

### SEO strategy

- **Demo:** SEO **optional**; focus on **in-product** narrative.  
- **Production direction:** **Public job** URLs (when jobs are public), **canonical** links, structured data **TBD**; **noindex** for **private** or **auth-gated** surfaces. **AI-generated** blurbs: guard against **thin/duplicate** content; share with legal/marketing.

### Accessibility level

- Target **WCAG 2.1 Level AA** for **primary** candidate + employer flows (keyboard, focus, contrast, forms, errors).  
- **Why** and **dispute** flows **accessible** (expand/collapse, **no** color-only status).  
- **Operator** console: **AA** where feasible; internal tools may phase—**customer-facing** paths first.

### Implementation considerations

- **Feature flags / config:** Align with domain section—**tunables** for fusion weights, thresholds, copy variants without redeploy where possible.  
- **i18n:** Structure copy for **future** locales; **v1** may be English-only.  
- **Security:** **CSP**, **secure cookies**, **CSRF** for session auth; **sanitized** rich text where users author.  
- **Skip (per CSV):** **native_features**, **cli_commands** unless explicitly added later.

## Project Scoping & Phased Development

### MVP strategy & philosophy

**MVP approach:** **Demonstration / experience MVP** — smallest slice that **shows** legible matching, honest **indexing**, **grounded Why**, **mismatch + dispute** intake, **AI-off** browse/apply, **boost vs merit** labeling, and **operator** visibility (lineage + config), so stakeholders **believe** the trust wedge. **Not** a revenue or payments MVP: **no live card/payout processing** required; fee **concepts** stay documented for future modules.

**Documentation philosophy:** **Full product map** remains in this PRD (**Product Scope**, **Vision**); **phasing** is **build order and learning sequence**, not removal of future capabilities from design.

**Resource requirements (indicative):** **TBD** — at minimum **full-stack web**, **ML/IR-friendly backend**, **vector store** capability, and **product/design** for copy and progressive disclosure; **ops/config** owner for demo **fixtures** vs **real** lineage.

**Definition of Done (Phase 1):** **Demo narrative complete** for the golden path—not “platform complete.” Stories outside the golden path default **blocked** unless they **unblock** that chain.

### MVP feature set (Phase 1)

**Golden path (Phase 1 runtime)**  
Single coherent chain the product must **run** end-to-end for the demo: **Publish (NL→structured) → Index/Reindex (honest status) → Match/Retrieve (hybrid path + degrades honestly) → Why (grounded v1) → Apply → Dispute/Mismatch → Operator view (lineage + config tunables)**. Other capabilities stay **specified** in this PRD and architecture but need **not** be **fully implemented** in Phase 1.

**Core user journeys supported (within golden path)**  
- Jordan: discovery + **Why** + apply + **AI-off** + **wrong Why → dispute** + **degraded** UX.  
- Morgan: **NL → structured** publish + **indexing/reindex** honesty + applicant list + **boost labeling**.  
- Riley: **typed disputes**, **evidence** view, **canary**/drift **hooks** (real or **labeled** demo), **config** tuning.  
- Dana path: **public “how it works”** + in-product **assist-not-decide** consistency (**minimal** but credible).  
- **API:** **stub** or minimal **versioned** surface for demo unless explicitly prioritized—avoid **half-real** plumbing **outside** the golden path.

**Must-have capabilities**  
- Hybrid retrieval (**vector + lexical**) with **fusion** tunable via **config** where feasible.  
- **job_version** / **material fields** for reindex semantics.  
- **Model/embedder/ranker** logging on **user-visible** inference and disputes.  
- **Paywall** as **UI/feature story** (assist depth, workflow ease, **better rec UX** where policy allows) — **without** processing payments; **no** user-facing **fake success** on money flows.  
- **Operator console** (or **clearly labeled** demo) for disputes + lineage + **non-code** tuning; every **Why** in the scripted demo has **operator click-through** to **lineage** (real or **fixture** IDs documented internally).

### Post-MVP features

**Phase 2 (growth)**  
- Deeper **dispute taxonomy**, admin scale, **fairness** slices, richer **experiments**.  
- **Employer screening** assist expansion (still **governed**).  
- **Real** payments rails when chosen; **idempotent** billing events aligned to documented **triggers**.  
- **SEO/SSR** for public jobs if needed; **syndication** with **abuse** gates hardened.

**Phase 3 (expansion)**  
- **Platform** features from **Vision**: API scale, **SSO/SCIM**, multi-region, mobile/PWA hardening, advanced career tools, **flagged** speculative capabilities — **when** strategy and trust ops match scope.

### Risk mitigation strategy

**Technical risks**  
- **Hybrid + lineage** complexity: **spike early** Milvus↔SQL **reindex**; **canary** queries; debounce **config** changes.  
- **LLM/Why alignment:** **grounded-first**; **degrade** not fabricate.  
- **Stack modes:** If **dense retrieval** is temporarily off for delivery, **operator-visible** **labeled** degraded mode—**no** silent “full AI” claims to users.

**Demo integrity**  
- **No** celebratory **payment success** UX without **real** rails; use **disabled** CTAs, copy, or **internal** “out of scope” notes.  
- Prefer **stubs** for integrations **outside** the golden path over **partially wired** systems that imply readiness.

**Market risks**  
- **“Transparency” skepticism:** pair **demo** with **qual** on **first wrong Why** and **paywall** comprehension (assist vs rank).  

**Resource risks**  
- If team shrinks: keep **one** end-to-end **golden path** **fully honest**; **stub** or **defer** satellite features rather than **faking** core trust.

## Functional Requirements

### Accounts, roles & organizations

- **FR1:** A candidate can create and authenticate an account.  
- **FR2:** An employer representative can create an account and associate it with an organization.  
- **FR3:** An organization can maintain a company profile separate from individual users.  
- **FR4:** A user acting for an agency can publish or manage jobs on behalf of a client organization with **posting-on-behalf** provenance when agency mode is enabled.  
- **FR5:** An operator can access an operator workspace with permissions that do not default to full employer/candidate data access without gating.  

### Candidate profile & data rights

- **FR6:** A candidate can provide résumé and profile materials used for discovery and matching.  
- **FR7:** A candidate can grant or withhold consent for use of their materials in personalized matching representations.  
- **FR8:** A candidate can disable personalized AI-assisted discovery while retaining non-personalized browse and apply (**AI-off** path).  
- **FR9:** A candidate can withdraw an application.  
- **FR10:** A candidate can request account deletion subject to documented retention and legal-hold rules.  

### Job authoring & lifecycle

- **FR11:** An employer can create a job posting starting from natural language with **editable** structured fields.  
- **FR12:** An employer can edit structured fields before and after publication.  
- **FR13:** The system associates **material** job changes with a version identifier suitable for indexing status and analytics joins.  
- **FR14:** An employer can observe **indexing or reindexing** status after publish or material edits.  
- **FR15:** An employer can remove or unpublish a job according to policy.  
- **FR16:** An organization can use publish **approval** workflows before a job becomes visible (when that capability is enabled).  

### Discovery, matching & ranking

- **FR17:** A candidate can browse or filter job opportunities.  
- **FR18:** The system can retrieve opportunities for a candidate using **personalized** matching when enabled and permitted.  
- **FR19:** The system can retrieve opportunities for a candidate using **non-personalized** retrieval when personalized AI features are off.  
- **FR20:** The system can fuse **multiple independent retrieval signals** into a ranked result set.  
- **FR21:** The system can surface whether a result includes **paid or boosted placement** distinctly from **organic** match signals.  

### Applications & employer triage

- **FR22:** A candidate can submit an application to a job.  
- **FR23:** An employer can view applicants for a job with applicable **source/placement** labeling.  
- **FR24:** An employer can move applicants through **pipeline stages** when pipeline features are enabled.  
- **FR25:** An employer can record structured evaluation inputs on applicants when that capability is enabled.  

### Transparency & explanations

- **FR26:** A candidate can view a **short** explanation of why a job was shown or recommended.  
- **FR27:** A user can expand explanation detail under **progressive disclosure** rules.  
- **FR28:** A user can see when matching or explanations are affected by **degraded** operation.  
- **FR29:** The system distinguishes **grounded** explanation elements from **non-verifiable** narrative when both may appear.  

### AI-assisted authoring

- **FR30:** An employer can use AI assistance to refine or draft parts of a job posting subject to editability and visibility rules.  
- **FR31:** A candidate can use AI assistance to refine profile or application materials within consent and visibility rules.  

### Trust, disputes & operator operations

- **FR32:** A user can submit a **dispute or mismatch** tied to a specific surfaced outcome and context.  
- **FR33:** An operator can review disputes by **type** with an evidence context suitable for investigation.  
- **FR34:** An operator can adjust **supported configuration** parameters (e.g. fusion weights, thresholds, feature flags) affecting matching and disclosure **without** a code deploy.  
- **FR35:** An operator can correlate user-visible outputs with **lineage metadata** sufficient for disputes (e.g. inference and ranking identity).  
- **FR36:** The system records **audit events** for material configuration changes that affect user-visible matching or explanations.  

### Monetization & tiers (demo boundary)

- **FR37:** A user can be placed in a **tier** that unlocks deeper AI assist, workflow conveniences, and improved discovery experiences according to documented rules **separate** from organic eligibility.  
- **FR38:** The system enforces tier-gated **assist and UX** capabilities **without** presenting **successful money movement** when payments are out of scope.  

### Public trust & integrity

- **FR39:** A visitor can read a **public operational description** of matching, AI assistance, and data use.  
- **FR40:** The system can apply **ingestion or syndication gates** for externally-derived jobs to protect index integrity (when enabled).  

### Integrations & exports

- **FR41:** An integrator can consume **versioned** job/application event contracts through an integration surface when enabled or stubbed for demo.  
- **FR42:** A user or authorized role can export **policy-allowed** account or activity summaries when that capability is implemented.  

### Notifications & employer discovery

- **FR43:** A user can receive notifications about **indexing**, **application**, or **dispute** state changes according to preferences and policy.  
- **FR44:** An employer can search or filter candidates or applications consistent with candidate consent and AI mode rules.  

### Organizational collaboration

- **FR45:** An organization can assign members **role-based permissions** (e.g. recruiter vs hiring manager) when RBAC is enabled.  

### Extended capabilities

- **FR46:** An employer can view **job-appropriate explanation signals** supporting ranking or shortlisting **within privacy and policy limits** (not a clone of the candidate-facing **Why** where inappropriate).  
- **FR47:** The system can **communicate material changes** to matching or indexing that affect a user’s results, within **progressive disclosure** rules.  
- **FR48:** A candidate can **save a search** and receive **alerts** when matching jobs change materially (**when that capability is enabled**).  
- **FR49:** A user can submit a **goodwill or policy** concern that **routes** consistently with public claims (Dana / escalation path), **without** pretending specific legal outcomes.  
- **FR50:** **Investigations** can be **traced** using a **single correlation identifier** from the initial user action through operator tooling (without dictating storage technology).  
- **FR51:** The system can apply **abuse and rate protections** at account, organization, or integration level **consistent with published policy**.

## Non-Functional Requirements

### Performance

- **P1 (golden path):** Core user actions on the demo path (**authenticate, publish, browse/search, open Why, apply, submit dispute, view operator lineage**) complete without **unbounded** client blocking; **specific p95/p99 budgets TBD**, with **documented** measurement points per route.  
- **P2 (matching):** Personalized and non-personalized retrieval respond within **agreed** service-level targets under nominal demo load (**targets TBD**); **degraded** mode meets a **stricter fallback ceiling** so users still obtain non-deceptive results quickly **with visible status**.  
- **P3 (indexing honesty):** Index/reindex status reflects backend state for the active **job_version** within a **defined maximum staleness** (**TBD**).  
- **P4 (client):** Primary routes meet **Core Web Vitals “good”** intent on **median** demo hardware (**per project-type section**); heavy assets must not block **Why** opening.  
- **P5 (config lag):** Effective retrieval and disclosure behavior reflects **material** operator configuration changes within **T_budget** (**TBD**) under nominal conditions.  
- **P6 (demo load):** System is validated under **declared** demo concurrency (**N TBD**) before stakeholder demos.

### Security

- **S1:** Authenticated sessions and privileged operator actions are protected against **common web attacks** (e.g. **CSRF** for cookie sessions, **XSS-safe** rendering for user-authored content) **per implementation review**.  
- **S2:** Sensitive data is encrypted **in transit** (TLS) for external boundaries; **encryption at rest** for stored PII and secrets **per environment policy**.  
- **S3:** **Role-based access** enforces least privilege for **candidate, employer, agency, operator** surfaces consistent with FRs.  
- **S4:** **Lineage and audit** data expose **only** what each role requires; operator forensics paths are **gated** and **logged**.  
- **S5:** **No demo scope** for real **cardholder** processing; any payment UX is **non-success** or **disabled** per scoping without weakening **auth/session** hygiene for the rest of the app.  
- **S6:** Secrets and third-party model credentials follow **rotation** and **least-privilege** handling **per security review** (successful payment processing **not** required for demo).

### Privacy & data retention

- **PR1:** Audit, lineage, and log **retention** plus **dispute-export** minimums satisfy **published** policies (**retention periods TBD**).

### Reliability & resilience

- **R1 (degraded honesty):** When underlying personalized or dense signals are **impaired**, users receive an **honest capability downgrade** and **visible status**; the system **does not present** full personalized or **high-fidelity explainer** behavior that would imply unavailable signals are present.  
- **R2 (traceability):** **Correlation identifiers** (per **FR50**) propagate across **UI → APIs → operator tooling** for golden-path flows **when implemented**; in **staging**, golden-path investigations achieve **full correlation coverage** except for an **enumerated** exception list (if any).  
- **R3 (quality gates):** **Canary or regression checks** for representation/ranking changes alert operators **before** user-visible quality collapse (**thresholds TBD**); failure triggers a **documented** operator response (**hold rollout** / **fallback** — **per ops playbook**).

### Accessibility

- **A1:** Primary candidate and employer flows meet **WCAG 2.1 Level AA** intent (keyboard, focus, contrast, forms, errors), consistent with **Web Application Specific Requirements**.  
- **A2:** **Why**, **dispute**, and **degraded-state** messaging do not rely on **color alone** for meaning.

### Integration

- **I1:** Public or partner integration contracts remain **versioned**; breaking changes require **version bump** and **documented** migration notes.  
- **I2:** Syndication or ingest paths meet **abuse/rate** expectations from **FR51** without starving legitimate demo traffic (**limits TBD**).

### Scalability (demo posture)

- **SC1:** Architecture defines **partition-friendly boundaries** (e.g. **organization**, **job partition key** — **TBD**) so capacity can grow without redesign of **job_version**, **consent**, and **dual-rail** retrieval concepts; **concrete capacity targets TBD** post-demo.
