---
stepsCompleted: [1, 2, 3, 4]
inputDocuments:
  - BMAD-output/brainstorming/brainstorming-session-2026-03-25.md
date: 2026-03-25
author: Connor
---

# Product Brief: Clearlane

## Executive Summary

We are building a two-sided freelance marketplace where **matching is legible**: hybrid semantic + lexical retrieval (e.g. Milvus + BM25), **disclosed scoring**, and in-product **“Why am I seeing this?”** — not a black-box ranker. Employers get **natural language → structured job postings** (editable); candidates get upload + **AI-assisted** résumé help with explicit **consent and visibility** (who can see drafts vs finalized profile). **Trust is the wedge**: human paths for **disputes** over bad or misleading AI outcomes, **audit trails** where AI was used, **data deletion** that covers SQL, vectors, and user-facing outcomes where policy allows, and an **AI-off** mode (directory search + filters only). **Monetization**: **success fees** and **tiers**, with a hard product rule — **paid placement and “match quality” stay separated** in UX and ranking math. **Positioning line**: AI **assists** matching and authoring; humans **decide** hire/reject; automated rejection (if ever) is out of scope until thresholds + appeals exist. **“Why”** uses **progressive disclosure**: a short default view (few signals + next actions) with optional detail, not compliance walls. **Assist-not-decide** is backed by **copy and UX contracts** (empty states, rejection flows, hiring controls) so behavior matches the claim, not only marketing.

---

## Core Vision

### Problem Statement

Freelance marketplaces optimize for scale and opacity: rankings are **hard to understand**, **hard to challenge**, and easy to confuse with **paid visibility**. Candidates and employers can’t see **why** a match happened, **what** data and models were involved, or **how** to fix a wrong outcome — while **fairness**, **gaming**, and **model/index drift** stay invisible. Side products: unclear **economics** (who pays when), **over-disclosure** that nobody reads, or disclosure that enables **gaming** the ranker.

### Problem Impact

Users lose **trust** and hit **disputes with no clear artifact** (score vs explanation vs embedding vs boost). Bad matches waste time; **unlabeled** paid placement and demographic-correlated retrieval create legal and brand risk. Weak **deletion** and **audit** semantics break privacy promises and incident response. **Ops teams** drown if every “bad AI vibe” becomes a human ticket without categories or scope.

### Why Existing Solutions Fall Short

Incumbents **rarely** expose retrieval, fusion, and **model lineage** in ways users can **act** on. Explanations are marketing or thin. Paid features blur into **merit**. Few offer a **credible AI-off path** or **dispute** paths tied to **engine + data** fixes. **Verification** is often vague (“AI background check”) — high legal surface without scope.

### Proposed Solution

A marketplace with **standardized** job and candidate representations, **hybrid** search/recommendation, and **tiered disclosure**: grounded signals (lexical hits, structured fields, semantic neighbors) **separated** from **interpretive** LLM copy where used. **Multi-model** routing (e.g. OpenRouter) with **logged** provider/model/version for user-visible and disputed outputs — **implemented in phases**: start with **high-signal metadata** on **dispute paths** and employer publish flows; expand lineage as the pipeline matures. **Separate internal operator audit** (full detail, PII-aware, retention-controlled) from **user-visible** explanations so press and product don’t over-claim “full transparency” before the evidence pipeline matches the promise. **SQL + Milvus** with **reindex** on edits; explicit **withdraw/delete** behavior documented (including what must be retained for fraud/legal). **Public “how it works”** plus **progressive disclosure** on “why” (short default + expandable depth). **Dispute categories** route to **human review** with **honest backlog posture** (throughput, visible queue status when needed) — **no blanket SLA** unless leadership commits to one; avoid promising infinite review depth. **Employer screening** is **assist-first** (summarize, sort) — not autonomous rejection without governance. **Assist-not-decide** is explicit in **product copy and UX patterns** (what the system may suggest vs what users must confirm) so positioning matches shipped behavior. **Geography and regulatory posture** treated as an explicit **open decision** until legal sets boundaries (avoid implying one global rule).

### Key Differentiators

1. **Legible AI** — hybrid retrieval + **explained** components; hygiene around single-number scores and non-grounded narratives; **progressive disclosure** for “why” surfaces.  
2. **Dual mode** — AI-assisted path vs **AI disabled** + directory.  
3. **Trust operations** — disputes (scoped by **category**), **phased** audit/logging with **internal vs user-visible** boundaries and **dispute-path priority** for evidence depth, deletion design, signaling when models/indexes change materially.  
4. **Monetization ethics** — success fee + subscriptions **without** conflating **boost** with **stated match quality**; candidate and employer fee story surfaced early.  
5. **Honest verification stance** — partner/consent-based checks where needed; no default social scraping as “background check.”  
6. **Assist-not-decide positioning** — **copy + UX contracts** (empty states, hiring/rejection flows) so AI **assists**; humans **decide**; regulators and users see consistent behavior.  
7. **Human review realism** — **typed dispute categories** and **candid backlog/queue posture** instead of implied unlimited human bandwidth or **SLA** unless explicitly promised.

## Target Users

**Segment priority:** **Jordan (freelancer)** and **Morgan (employer)** are the **liquidity and revenue core**. **Riley (trust/ops)** is a **primary role** in the trust story: typed disputes, phased audit boundaries, honest queue posture — resourced to match **disclosed** capabilities, not infinite review. **Dana** owns the **policy / press** surface; **finance and vendor** owners are **systems-level** (payments, model routing spend). **Agency / third-party poster** is a **first-class** segment when you serve B2B2C — same trust rules, **posting-on-behalf** provenance required.

### Primary Users

**1. Jordan Reyes — full-stack freelancer**  
Independent contractor, 5+ years, mixes short gigs and longer embeds. **Context:** Sources leads across channels; skeptical of opaque ranking. **Motivation:** Relevant work, fair visibility, control over AI use on their profile. **Problem today:** Can’t see **why** they rank; fears paid placement dressed as merit; **first badly wrong “why”** is a churn moment. **Workarounds:** Keyword stuffing, spray applications, off-platform DMs. **Success:** Clear **short “why”** with a **one-tap mismatch report** (pre-filled from surfaced signals); credible **withdraw/delete**; **AI-off** browse when wanted. **Onboarding:** Explicit **what employers see by default** vs **draft** AI suggestions.

**2. Morgan Brooks — hiring lead, small product org**  
Needs speed and quality, not full-time recruiting. **Motivation:** **NL → structured post**, qualified applicants, **labeled** paid placement vs merit. **Problem:** Noisy pipelines; fear that “AI screening” implies **auto-reject** liability. **Success:** Clean structured posting fast; applicant views with **honest boost labeling**; **assist-only** triage until governed gates exist. **After material post edits:** UI shows **indexing / reindex status** (e.g. queued · ready · failed), **last indexed** time, and **refresh matches** — **no silent** rank changes without acknowledgment.

**3. Riley Okafor — trust & safety / ops**  
Runs fraud, abuse, and AI/dispute escalations. **Motivation:** Categories, evidence, **throughput honesty**. **Success:** Typed disputes, **internal vs user-visible** audit, **dispute-path-priority** logging, queue depth as operational truth. **Internal discovery / runway:** vendor + **security** review (e.g. OpenRouter), **Milvus / embedding** incidents, on-call runbooks — not only “hire and read policy.”

### Secondary Users

**4. Dana Park — regulator / journalist / skeptical reader**  
**Journey:** Public **how it works** + policy → may escalate via **in-product complaint, press, or regulator**; in-product and external **copy must match** assist-not-decide **contracts**.

**5. Finance & integration owners**  
Own **fee triggers**, payouts, **model routing** cost controls; treated as **enabling systems**, not primary JTBD personas unless scope adds a named finance buyer.

### Verification & credentials (cross-persona)

Do **not** market default **“background checks”** unless legal owns the term and **adverse-action / jurisdiction** workflows. Prefer **partner-scoped** optional checks: **badge and result object** (`provider`, `check_type`, `scope`, `timestamp`) **stored separately** from **match / rank** in UX and data model. Jordan sees **what was checked and by whom**; Morgan sees **optional signal**, never conflated with **“recommended because verified.”**

### User Journey

| Stage | Jordan | Morgan | Riley | Dana |
|--------|--------|--------|--------|------|
| **Discovery** | Peers, communities, comparison on transparency | Must fill role quickly | Hired/contracted for launch; vendor security path | Landing on policy / investigative angle |
| **Onboarding** | Profile + résumé; **consent** for embeddings; **visibility** promises | Company + NL job → structured fields; **indexing status** on publish | Queue categories, audit training, runbooks | Maps public claims to product behavior |
| **Core usage** | Feed + directory; **short why**; apply / **mismatch report** / withdraw | Edits with **reindex** UX; triage; labeled boosts | Disputes by type; phased logs; incidents | **Escalation** if gap between copy and behavior |
| **Success moment** | **Why** matched reality or dispute path felt **dignified** | Strong shortlist + honest economics | Tickets are **typed** and **actionable** | Narrative aligns with shipped assists |
| **Long-term** | Stays if delete, fees, explanations stay credible | Renews if tier/boost story stays honest | Scales with **real** or **admitted best-effort** capacity | Trust in **consistency** of positioning |

**Agency / third-party poster** — full journey row when enabled: **posting-on-behalf** provenance, client billing vs agency fee flow, audit exports that attribute **who** acted for **whom**.

## Product scope & capability map (full product)

_Build target: a complete marketplace — AI-accelerated delivery, same product and trust promises. Grouped for planning; not a “minimal” subset._

### Matching, search & recommendations

- **Hybrid retrieval:** dense vectors + **BM25** / lexical + optional **sparse-learned** signals; **fusion** weights exposed where policy allows.  
- **Multi-representation:** separate embeddings for **skills**, **full narrative**, **portfolio text**, **employer brand**; late **cross-attention** or **rerankers** (learning-to-rank, calibrated probabilities).  
- **Cold start:** explicit preferences, onboarding quizzes, **transfer** from uploaded résumé only with consent.  
- **Personalization tiers:** session-only → profile-level → **private** user models with kill switch (**AI-off**).  
- **Experiments:** shadow traffic, interleaving, **uplift** on hires not just clicks; **guardrail** metrics per cohort.  
- **Discovery UX:** **For you**, **following** employers, **saved searches**, **alerts**, **similar jobs**, **career path** suggestions (labeled assist).  
- **Directory / non-personalized** lane always available: filters, sort, geography, rate, **verified-only** views.

### Authoring, profiles & structured data

- **NL → structured** jobs and profiles; **templates** by role family; **employer voice** memory (approved tone).  
- **Rich media:** portfolio, file uploads, **code sample** pointers, presentation links; **parsers** for PDF/DOC.  
- **Company graph:** teams, hiring managers, **approval chains** before publish.  
- **Localization:** multi-language NL ingest + UI; **locale-aware** ranking features where legal.  
- **Schema evolution:** versioned **job + candidate** ontology; **migration** tools when fields change; **reindex all**.

### Employer workflow & collaboration

- **Pipeline stages** (customizable), **tags**, **internal comments**, **@mentions**, **SLAs** per stage.  
- **Scheduling** integrations (Calendly-class), **video** interview links.  
- **Structured feedback** on applicants (rubrics) — **assist** to summarize, **human** signs off.  
- **Team roles:** recruiter vs hiring manager vs finance **permissions**.  
- **Analytics:** funnel time, source quality, **boost vs organic** performance **on labeled charts**.

### Candidate experience

- **One-click apply** variants, **cover letter** assist (opt-in), **application caps** to reduce spam.  
- **Status tracking**, **nudges**, **withdraw** with audit trail.  
- **Career tools:** rate benchmarking (privacy-preserving), **skill gap** suggestions tied to **courses** (affiliate or not — disclose).

### Trust, transparency & disputes

- **Why panels:** grounded spans + structured factors; optional **LLM narrative** layer clearly **labeled non-verifiable** if used.  
- **Dispute taxonomy:** discrimination concern, wrong explanation, **index drift**, billing, **fraud**; **evidence packets** auto-assembled per type.  
- **Human review** console: overrides, **cohort** escalation, link to **model change** root cause.  
- **User-facing audit** export; **internal** forensic mode with **PII** gates.  
- **Model / index changelog** surfaced in product (“**what changed** since you last looked”).  
- **Fairness program:** offline eval suites, **slice monitoring**, **appeals** with published **transparency reports** (where legal permits).

### AI-off & human-only paths

- Per-account **AI-off**: no personalized vectors/LLM assist in user-controlled flows; **deterministic** browse/apply.  
- **Org policy:** employers can require **human review** before any **message** or **shortlist** goes out.

### Verification & compliance-facing features

- **Partner integrations** (identity, right-to-work, professional licenses) with **consent** UX; **badge** never equals rank.  
- **Adverse action** workflows when legally required.  
- **Data subject:** access, portability, **erasure** with **provable** vector tombstone + log redaction stories.

### Fraud, safety & integrity

- **Job ingest** scoring: org age, payment, domain signals **separate** from candidate ranking.  
- **Sybil** resistance, **rate limits**, **device** intelligence (careful privacy).  
- **Chargeback** and **off-platform** circumvention playbooks.

### Monetization & packaging

- **Success fees** with **defined triggers**; **volume** tiers.  
- **Subscriptions** for both sides: assists, **extra seats**, **lower** take rate — **never** sold as “better match” without separating placement math.  
- **Labeled** sponsored slots, **featured employer**, **newsletter** placements.  
- **Invoicing**, **tax docs**, **currency**, **payout** scheduling.

### Platform, ecosystem & scale

- **Public API** (post jobs, applications webhooks), **partner** job syndication **with abuse gates**.  
- **SSO**, **SCIM**, **org hierarchy** for mid-market / enterprise.  
- **Mobile** apps or PWA-first with **push** notifications.  
- **Multi-region** deploy, **data residency** options, **DR** drills.  
- **Observability:** trace ids from **UI → ranker → vector store**; cost accounting per **tenant**.

### Advanced / speculative (flagged)

- **Federated** or **on-device** embeddings for extreme privacy SKUs.  
- **Negotiation / contract** assist with **lawyer-reviewed** templates by jurisdiction.  
- **Team formation** marketplace (squads) — multi-person contracts.  
- **API marketplace** for skills tests with **anti-cheating** partners.

## Success Metrics

**Hierarchy:** **North star** (one primary) → **guardrails** (trust, fairness, cost) → **diagnostics** (feature engagement). Avoid competing “primary” metrics.

### User success

**Legibility & trust (Jordan + Morgan)**  
- **Grounded “why” engagement:** % of feed/job views where the user expands **Why** (leading); baseline first, then target band.  
- **Trust load:** Disputes / mismatch per **1k matches** — segment by **whether Why was shown** so push-to-expand experiments don’t corrupt interpretation.  
- **Explanation–outcome alignment:** % of applications with **no** mismatch/dispute in **7** days (**weak signal**) — always pair with **stratified qualitative** samples (N/week by segment).  
- **AI-off utility — “active” definition:** User has **AI-off** and in the last **28** days has **≥1 apply or ≥1 publish** (tunable); proves directory/BM25 path is viable.

**Employer throughput (Morgan)**  
- **Time to structured post:** Median NL draft → **published**.  
- **Index honesty:** Material edits (per **indexing spec**: field list / `job_version` bump rules) reach **ready** within SLO; cap failed reindex; **job_version** (or equivalent) is the **join key** for metrics + Morgan UX.

**Ops & fairness (Riley)**  
- **Queue truth vs action:** Depth/age vs **p50/p95 time-to-first-meaningful-action** (publish percentiles when sample honest).  
- **Recommendation incidents:** MTTD/MTTR for **embedding/index** regressions — detection via **canaries / drift hooks**, not only tickets.

### Business objectives

**Near term:** Stand up the **metrics hierarchy**; pick **one** headline outcome metric plus **guardrails** (disputes, cost of AI, boost/merit separation) and instrument end-to-end. **Liquidity:** grow **depth** in priority corridors without sacrificing **trust load** capacity.  
**Scaling:** Grow **GMV / completed engagements** on an agreed **fee trigger**; expand **subscription** and **labeled** placement revenue as **orthogonal** products; keep **trust load** scaling **sublinearly** with volume (automation + honest capacity communication).

### Key Performance Indicators

| KPI | Definition | Notes |
|-----|------------|--------|
| **North star (primary outcome)** | **Single** headline metric owned by leadership — typically **completed engagements** on an agreed billing trigger, with **trust guardrails** (disputes, fairness slices) | Don’t optimize competing “stars” |
| **North star (leading)** | Early signal while outcome data is thin — e.g. weekly **qualified applies** free of 7d dispute, or **shortlist velocity** | Graduate to primary outcome as events mature |
| **Liquidity** | Active structured jobs × match-eligible profiles (consent + **AI mode** respected) | AI-off users count if browse/apply eligible |
| **Funnel quality** | Qualified view → apply → shortlist → outcome | Don’t optimize raw applies |
| **Revenue** | Success fees; subscription MRR; **labeled** boost/placement separate | Board breakdown |
| **Trust load** | Disputes + mismatches per 1k matches, **conditional** cohorts | See Why-shown segmentation |
| **Cost of AI** | **Split:** vector/index compute vs **LLM token** spend per 1k recs / per 1k NL assists | Vendor negotiation |
| **Verification (when shipped)** | Opt-in rate; QA: verify **never** equals rank | Partner dependent |

### AI-off (for measurement & product)

**Meaning:** For that account, **no** personalized vector/LLM **assist** in discovery/posting/profile flows they control; **SQL + filters + optional lexical (BM25)** browse/apply only; **platform safety / fraud ML** may still run — disclosed at policy level. **Not** “no algorithms anywhere.”

### Measurement notes (engineering)

- **`job_version` / materiality:** Only declared field changes bump version and trigger reindex SLO metrics.  
- **Join keys:** API responses expose **schema/version** for matches so UX, disputes, and metrics **join** cleanly.
