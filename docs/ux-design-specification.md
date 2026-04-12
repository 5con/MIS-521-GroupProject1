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
  - 9
  - 10
  - 11
  - 12
  - 13
  - 14
lastStep: 14
uxDesignWorkflowStatus: complete
uxDesignWorkflowCompletedAt: '2026-03-25'
inputDocuments:
  - BMAD-output/planning-artifacts/product-brief-BMAD-2026-03-25.md
  - BMAD-output/planning-artifacts/prd.md
  - BMAD-output/brainstorming/brainstorming-session-2026-03-25.md
  - BMAD-output/excalidraw-diagrams/dataflow-2026-03-25.excalidraw
---

# UX Design Specification Clearlane

**Author:** Connor
**Date:** 2026-03-25

---

## Executive Summary

### Project Vision

Clearlane is a browser-first, two-sided freelance marketplace where recommendations are **legible**: hybrid matching (**cosine dense** embeddings when configured, **lexical** and **structured** signals, optional **LLM fit blend** for personalized discovery), **embedding clusters** surfaced as lightweight labels and used to diversify the feed, a **short default "Why"** with **progressive disclosure**, honest **indexing and reindex** tied to **versioned** jobs/profiles, and **AI-off** browse/apply on the same data model. **Paid or boosted surfacing** stays **explicitly labeled** and **orthogonal** to stated organic match quality. Trust operations—**typed disputes**, **evidence-friendly** tooling, and **lineage**—are first-class. **Evaluation billing** only (no live payment processing). Positioning is **assist-not-decide**: AI helps drafting, discovery scoring (display), and employer **applicant sort/filter**—never automatic accept/deny from AI; humans own hire/reject. Candidates see application states **not applied / applied / denied / accepted** (plus withdrawn).

### Target Users

- **Jordan (freelancer):** Needs relevant work, credible **Why**, control over AI participation (**AI-off**), and recoverable trust when explanations are wrong (**mismatch / dispute** pre-filled from shown signals). Mobile-heavy; cares about consent, visibility of drafts vs published profile, and deletion/withdraw credibility.
- **Morgan (employer):** Needs fast **NL → structured** posts, visible **reindex** after material edits, honest failure/retry, and applicant views with **clear boost vs organic** labeling. Desktop/tablet primary; needs assist-only triage without implied auto-reject.
- **Riley (trust / ops):** Needs **typed** disputes, correlation-friendly **lineage**, **config** adjustments without always shipping code, and honest queue/backlog posture reflected in internal tools.
- **Dana (regulator / press / reader):** Judges alignment between **public** explanation and **in-product** behavior; UX and copy must not overclaim "full transparency."
- **Agency / third-party poster (when enabled):** Needs **posting-on-behalf** provenance and audits that tie **actor → client → job version**.
- **API / integration consumers:** Need **versioned** payloads/events and the same **boost vs merit** honesty when jobs or applications sync externally.

### Key Design Challenges

1. **Progressive disclosure for "Why"** — ship a **grounded-first** default; expand to deeper factors; if LLM narrative appears, it must read as **non-verifiable** when applicable; **degraded** retrieval must show **status**, not fabricated explanations.
2. **Indexing honesty** — surface **queued / ready / failed** (and refresh affordances) for material changes; ensure users perceive **job_version**-aligned results without silent drift.
3. **Monetization ethics in the interface** — tiers unlock **assist depth, workflow, and discovery experience**; **never** merge paid placement with **organic** eligibility storytelling; fee/payment demo must avoid **fake success** on money.
4. **Dual-rail clarity** — **personalized** path vs **AI-off** directory must be understandable; capability claims stay honest when vectors or models are impaired.
5. **Cross-surface consistency** — reuse one **progressive disclosure contract** (expand/collapse semantics, labels for grounded vs interpretive) across feed, job detail, and dispute intake so legibility does not feel like three different products.
6. **Cross-audience consistency** — operator tooling can be rich, but **user-facing** surfaces stay within **evidenced** claims; assist-not-decide **copy** matches **flows** (especially hiring and rejection).
7. **Accessibility and responsiveness** — WCAG **2.1 AA** intent on primary flows; **Why**, disputes, and **status** (including degraded) must not rely on color alone; candidate flows **mobile-first**; employer **data-dense** UIs need progressive table/detail patterns.

### Design Opportunities

1. **Signature "Why" interaction** — few high-signal factors up front, meaningful expansion, and a **one-tap** path from wrong explanations to **mismatch/dispute** with context carried forward ("weaponized for the user" — no blank forms).
2. **Reindex as trust UX** — treat freshness and version alignment as a visible **system promise**, not a backend footnote.
3. **Honest economics UX** — charts and labels that show **boost vs organic** performance separately reinforce the wedge and reduce "black box + paid" cynicism; paywall story passes a **glance test** (paid = assist + workflow + experience, not secret rank).
4. **Onboarding that teaches the contract** — consent, **what others see**, and **AI-off** upfront reduce later disputes and surprise.
5. **Operator-config narrative** — design patterns that mirror "tunables + audit events" help Riley without leaking internal forensics to candidates/employers by default.

## Core User Experience

### Defining Experience

**Candidate core loop (Jordan):** Repeatedly **scan opportunities → open a short grounded Why → commit** (apply, save, pass, or challenge). **Why** is the trust bridge to **apply**; it explains without replacing the primary action.

**Employer core loop (Morgan):** **NL → structured post → publish → watch indexing/reindex resolve to ready** → review applicants with honest boost labels. The irreplaceable employer beat is **material edits reflected in index state** so applicants are never ranked against a stale snapshot.

Both loops are **first-class in the demo**; neither is treated as a second-tier screen.

### Platform Strategy

- **Primary:** browser **SPA-class** logged-in product — fast transitions, rich client state for Why and indexing.
- **Responsive:** **Mobile-first** for Jordan (feed, Why, apply, directory); **desktop-optimized** for Morgan (pipelines, tables); tablet-usable for both.
- **Input:** touch + mouse/keyboard; no **hover-only** affordances for essential meaning.
- **Real-time:** **poll-first** acceptable for reindex/dispute status in demo; WebSocket/SSE later.
- **Offline:** not a Phase-1 requirement; **degraded online** modes (e.g. lexical-only, reduced explanation depth) **are** — with explicit UI (see Effortless).
- **Evolution:** **Public job URLs / SEO** will likely require **SSR, MPA shell, or static rendering** in a later track; **SPA-first** for demo is fine if we document that direction so UX does not overfit to client-only navigation.
- **Accessibility:** **WCAG 2.1 Level AA** intent on primary candidate and employer flows.

### Effortless Interactions

- **One tap** from “this Why feels wrong” → **mismatch/dispute** with surfaced signals pre-attached.
- **Default Why** scannable in seconds; expansion is optional, not homework.
- **Apply and publish stay reachable** — explanation **enhances** primary actions; it does **not** gate them while Why loads or expands.
- **NL → structured post** that Morgan can edit in place without fighting the model.
- **Clear indexing states** (queued / ready / failed / retry) without support tickets.
- **Boost vs organic** readable at a glance on lists and detail views.
- **AI-off:** flipping modes does not feel punitive — same core tasks remain possible on the directory path.
- **Honesty / degraded banner:** one **consistent pattern** when capability drops (e.g. lexical fallback, “explanation reduced”) so engineering and design do not improvise conflicting messages.

### Critical Success Moments

- **Jordan:** “The Why matches how I’d pitch myself in an interview” — trust lands; or **wrong-Why** recovery feels dignified, not gaslit.
- **Morgan:** First **material edit → reindex ready** with no silent change to applicant experience.
- **Both:** first encounter with **paid/boost** labeling reads as honest economics, not hidden pay-to-win.
- **Make-or-break failures:** fabricated or over-precise explanations in **degraded** mode; **apply** or **publish** blocked or buried behind explanation chrome.

### Experience Principles

1. **Grounded before loud** — default UI shows measurable factors; interpretive help is labeled and optional.
2. **Same disclosure contract everywhere** — Why, mismatch, and indexing reuse one mental model for progressive disclosure.
3. **Honest capability** — degraded, AI-off, and boost states are visible; never imply signals that are not present.
4. **Assist-not-decide in the flow** — not only in marketing: hiring and triage UX never imply autonomous rejection without governance.
5. **Mobile dignity** — Why, dispute, and apply must feel as serious on small screens as on desktop.
6. **Primary action isn’t hostage to explanation** — Why loads progressively; apply and publish remain primary.

## Desired Emotional Response

### Primary Emotional Goals

1. **Informed, not played** — users feel the system shows its work enough to decide (apply, pass, hire, dispute) without drowning them.
2. **Unarmored clarity (Jordan)** — candidates can lower their guard because the UI **admits limits**; degraded and partial-signal states sound like *“we have less to show right now,”* not blame or cheerleading.
3. **Outwardly fair operator (Morgan)** — employers feel **legitimate** using paid surfacing: labels plus **virtuous** tone (no *hack the funnel* vibe); boost chips tie to a **“why this is labeled”** affordance where space allows.
4. **In control of AI** — explicit modes (**AI-off**, consent, drafts vs published) so “smart” reads as optional power, not a hidden hand.
5. **Respected when things break** — wrong explanations, failed reindex, or degraded retrieval feel honest and recoverable; **system accountability**, not user fault.
6. **Alignment you can screenshot** — in-product behavior doesn’t contradict public “how it works”; avoid **moral licensing** (noble marketing, stingy surfaces).

The feeling advocates might repeat: **“I know what’s going on.”**

### Emotional Journey Mapping

| Stage | Jordan (candidate) | Morgan (employer) |
|--------|---------------------|-------------------|
| **First contact** | Curious skepticism → *“They’re not hiding the ranker behind vibes.”* | Relief: fast posting **without** surrendering control of the structured post |
| **Core use** | Focused momentum: scan → Why → apply; **calm** reading — **no performative “AI” shimmer** stealing focus while grounded factors load | **Steady confidence**: indexing tracks edits; applicants read cleanly (boost vs organic) |
| **Pace / silence** | The moments **between** opening Why and deciding get **breathing room** — no anxious pseudo-loading theater | Same where status matters: reindex updates feel **deliberate**, not hyperactive |
| **After success** | Proud fit — *“That Why matched my story.”* | *“My post is what applicants matched against.”* |
| **After failure** | **Dignified tension**: mismatch opens by **naming the disconnect** in plain language (explanation vs profile/job), then offers the prefilled path | **Actionable stress**: failed reindex shows next step, not a void |
| **Return use** | Familiar trust: Why, honesty banner, disputes feel **predictable** | Same for reindex + labels |

**Cross-persona (Riley):** operationally grounded queues. **(Dana):** narrative consistency — public claims and product **feel the same** if someone compared them side by side.

### Micro-Emotions

**Prioritize:**

- **Trust > spectacle** (grounded Why beats clever animation)
- **Confidence > confusion** (single disclosure contract, stable language)
- **Agency > anxiety** (AI-off, withdraw/delete feel real)
- **Clarity > cleverness** in paywall and boost copy
- **Restraint > manufactured intimacy** — assistant voice avoids chummy *“I know you”* vibes; trust from **bounded** claims

**Actively avoid:**

- **Humiliation** (blaming users for model errors)
- **Creepy omniscience** (overclaiming what the model “knows”)
- **Compliance fatigue** (walls of disclosure before value)
- **Betrayal moment** — organic-looking placement that was paid without label
- **Manufactured intimacy** from AI surfaces that pretend deep personal knowledge

### Design Implications

| Desired feeling | UX direction |
|-----------------|--------------|
| **Informed** | Short default Why; progressive depth; degraded = status + reduced detail, not fake precision |
| **Unarmored clarity** | Degraded/partial copy is **plain about limits**; no false cheer or user blame |
| **Outwardly fair (Morgan)** | Boost/sponsored **chips +** link/tooltip pattern for **why this placement is labeled** (not legalese) |
| **In control** | Visible AI mode; consent/visibility in onboarding; edit-in-place on NL→structured |
| **Respected when wrong** | Mismatch/dispute **pre-filled** from shown signals; **first line names the disconnect** (e.g. explanation vs profile/job) |
| **Economically safe** | Consistent badge/label pattern wherever lists appear; tier messaging passes glance test (assist + workflow, not secret rank) |
| **Calm competence** | Restrained UI around rank; **honesty banner** pattern for capability drops (see Core UX) |
| **Honest pace** | Avoid performative loading or “magic” motion while users read Why or indexing status |

### Anti-emotions (explicit non-goals)

- **“Wow, magic AI!”** at the expense of legibility  
- **“I must be stupid”** when Why is wrong or empty  
- **“They’re rigging the game”** when economics and merit are conflated  
- **Duped** — marketing / public story promises more inspection or fairness than the live product  

### Emotional Design Principles

1. **Honesty is a mood** — copy, pacing, and motion **slow down** when the system is uncertain; never cheerful false confidence.  
2. **Same emotional contract as disclosure contract** — patterns that teach trust once **repeat** so users learn once.  
3. **Dignity is non-negotiable** — dispute, deletion, and degraded paths use neutral, respectful framing (especially Jordan on mobile).  
4. **Earned delight only** — small satisfactions from **clarity** (e.g. reindex → ready), not gimmicks.  
5. **Assist-not-decide felt, not only said** — hiring and triage emotions skew deliberate and human-owned, never auto-punitive.  
6. **Restraint builds trust** — fewer confident claims, more bounded truth; especially for AI-authored or interpretive layers.

## UX Pattern Analysis & Inspiration

### Inspiring Products Analysis

**Pattern sources (illustrative — replace with your canon list of real products when ready):** the table below names **problem families**, not a mandate to mimic any one brand’s visual skin. **Demo stance:** steal **status semantics** (pending → ready / failed, honest degraded states) and **IA habits**; do **not** cargo-cult glossy marketing chrome.

| Pattern source / analogy | What it does well (UX-relevant) | Clearlane hook |
|--------------------------|----------------------------------|-----------|
| **Job / talent marketplaces** (LinkedIn Jobs–class behaviors) | Dense lists that still scan; employer inbox mental model; saved searches | Applicant pipeline + filters; **never** “top picks” without boost/organic truth |
| **Payment / ops dashboards** (Stripe Dashboard–class **semantics**) | Timelines, **next action** on failure, restrained success states | **Indexing / reindex** honesty; degraded retrieval — **boring = trustworthy** |
| **Ad “why am I seeing this”** surfaces | Short default + optional depth | **Progressive Why** — Clearlane stays **more grounded**, less promo tone |
| **Layered consent** (medical / research consent **adjacent**, not iOS-settings cosplay) | Short risk line up front; detail on demand | Embeddings consent, **what employers see**, drafts vs published — avoid telemetry-toggle metaphor |
| **Shipment / airline trackers** | Single legible **status** + explicit failure | **Honesty banner**; no flight-board motion theater |

**Information hierarchy rule (borrow the idea, not the pixels):** (1) **what this is** — job title / match context; (2) **paid vs organic truth**; (3) **next action** (apply, retry reindex, expand Why); (4) **optional depth**. If a reference product scrambles that order in mockups, drop the reference for that screen.

**MVP discipline:** pick **~3 hero pattern steals** for the team (e.g. list scan + chips, status timeline semantics, progressive disclosure component) and treat everything else as **background reading** — avoid Frankenstein.

### Transferable UX Patterns

**Navigation & IA**

- **Dual home surfaces** — candidate discovery (feed/directory) vs employer job/post dashboard; shared components (Why row, chip vocabulary) across both.
- **Deep-linkable job context** — future public URLs / share without breaking **job_version** narrative.

**Interaction**

- **One progressive-disclosure family** for Why, boost “why labeled,” and light dispute context (same expand contract as Core UX).
- **Chip/badge vocabulary** — organic vs sponsored vs boosted on cards, tables, detail headers.
- **Primary action dock** — apply / publish stay reachable while explanation panels load or expand.
- **Inspector-style lineage** (demo) — operator or power employer follows correlation / lineage without abandoning human-readable job/application context.

**Visual / motion**

- **Low spectacle budget** — calm type and motion; trust reads as **quiet competence** (Desired Emotional Response). No flight-board or “AI shimmer” while users read grounded factors.
- **State-first color** — semantic color for indexing and degraded states; **never color-only meaning** (WCAG).

### Anti-Patterns to Avoid

- **Black-box “recommended for you”** with no factors and no boost separation.
- **Spinner-only indexing** — no queued / ready / failed or version alignment story.
- **Paywall or boost** changing order **without** labeling — pay-to-win emotion.
- **Compliance walls before value** — long transparency dumps ahead of the task.
- **OS privacy-settings cosplay** for embedding consent — wrong mental model; use **short risk + layered detail**.
- **Chummy assistant / omniscience** (manufactured intimacy).
- **Fake success** on payments in demo scope.
- **Gating apply** behind long Why or disclosure (primary action principle).

### Design Inspiration Strategy

**Adopt (semantics, not necessarily chrome)**

- **Explicit status timelines** — indexing, reindex failure, degraded retrieval (payment-ops / tracker **behavior**).
- **Short “why” affordance** — scannable default, optional depth (ad-pattern **shape** only; BMAD content stays grounded per PRD).
- **Layered consent** — embedding + visibility in plain language with detail on demand.

**Adapt**

- **Employer pipeline tables** — simplify for demo; progressive disclosure on narrow viewports; boost column where relevant.
- **Explainability depth** — cap interpretive LLM behind explicit non-verifiable labeling; more engineer-honest than consumer ad disclosures.

**Reject**

- **Merit-looking slots** that are paid without label.
- **Magic score** or omniscient ranker story.
- **Celebratory / deceptive** money UX when rails are out of scope.
- **High-motion** or **decorative** hierarchy that fights the **title → truth → action → depth** stack.

**Clearlane uniqueness:** marketplace-familiar **IA** + **money-grade status honesty** + **progressive Why** tied to **versioned jobs** and **lineage** — a deliberate combo, not a single reference product.

## Design System Foundation

### 1.1 Design System Choice

**Primary direction:** **Themeable headless primitives + utility styling** — **Radix UI**-based components with **Tailwind CSS**, following the **shadcn/ui** pattern (components live in-repo; theme via **design tokens**).

**Thermal zones (party synthesis):**

- **Jordan surfaces** — touch-first, calm, **not** “internal admin” defaults; this path prioritizes **custom restraint** over stock dense widgets.
- **Morgan / Riley dense surfaces** — tables, filters, queue views; **optional alternate** if schedule demands: **MUI** (especially **Data Grid**) with aggressive theming to strip Material “glint,” or **TanStack Table** + headless cells on the Radix path.

**Spike gate (before employer epic hardens):** **≤1 dev-day** to choose **TanStack Table vs MUI Data Grid** for applicant pipelines; **freeze** the choice for demo scope.

**Fully custom DS from scratch:** non-default for v1 — too slow for golden path without dedicated design bandwidth. **Ant Design** remains optional only if the team **wants** enterprise-default visual language.

*Framework note:* PRD assumes a **modern SPA**; mapping above is **React-first**. **Vue / Svelte:** use **stack-native** accessible primitives (Reka, bits-ui, etc.) but keep the **same tokens, semantic alerts, and single disclosure primitive** below.

### Rationale for Selection

1. **Accessibility first** — Radix-class primitives underpin **keyboard, focus, and disclosure** for **Why**, **mismatch**, and **honesty banners**.
2. **Speed without cosplay** — chips, alerts, dialogs, collapsibles ship fast; **inspiration strategy** says steal **semantics** not Big Tech skin — tokenized Tailwind supports a **quiet, Clearlane-specific** look.
3. **Density on demand** — employer/ops views can go tight without fighting a toy kit; table layer chosen after **spike**.
4. **Brand = restraint** — MUI **defaults** skew “internal admin”; fine for **Riley** if velocity wins, **risky** for **Jordan** without re-skin — Radix-first default preserves **unarmored clarity**.

### Implementation Approach

1. **Tokens first** — color, type, radius, spacing, elevation; **semantic tokens** for **indexing**, **degraded retrieval**, **boost**, **organic**, **sponsored** (see **Matching backbone** below).
2. **One disclosure primitive, many skins** — same `Collapsible`/`Accordion` **behavior** for Why default, boost “why labeled,” and light dispute context; **do not fork** three accordion implementations.
3. **Core MVP set** — `Button`, `Badge/Chip`, `Card`, disclosure primitive, `Alert`/`Callout` (**honesty banner** variants), `Dialog`/`Sheet`, `Tabs`, `Tooltip`, table + sticky header patterns, forms with **inline validation** (NL→structured posting).
4. **Composite row pattern** — job card / match row encapsulates **title/context → paid truth → actions → expandable depth** (inspiration hierarchy rule) so Why + boost + status don’t sprawl as one-off layouts.
5. **Packages layout** — candidate mobile **primary action dock**; employer **split view** or secondary panel where listing + detail helps; **Riley** may use slightly **faster internal-tool styling** if product agrees, without breaking candidate-facing **semantic vocabulary**.

### Customization Strategy

- **Visual identity:** neutral, high-readability; **one accent** for primary actions; **distinct** treatment for sponsored/boost — **never** reuse primary accent to imply “better match.”
- **Motion:** minimal; **no** decorative loaders on Why surfaces (**honest pace**).
- **Dark mode:** Phase 2 if needed; re-validate **status** and **degraded** distinguishability.
- **i18n-safe** layouts — English v1 per PRD; chips and banners tolerate longer strings.

### Open decision (eng kickoff)

Confirm **React + shadcn-style** vs **MUI-first** vs org standard; UX patterns and **tokens** above are **library-agnostic**.

### Matching & recommendation engine — backbone contract (for UX + DS)

The retrieval stack is not “a screen” — but **every trust surface depends on its contracts**. Design and components assume the following **product-level** facts (aligned with PRD dual-rail story):

**Dual rail (user-visible modes)**

| Mode | User meaning (copy-level) | UI implications |
|------|---------------------------|-----------------|
| **Personalized (AI-assisted)** | Vectors + lexical + fusion per policy; **Why** may cite multiple signal families | Default candidate path when consent + mode allow |
| **AI-off** | **Directory / deterministic** lane per policy — **not** “no algorithms anywhere” | Distinct **honest capability** banner when users expect personalization but mode forbids it; **same** job catalog mental model |

**Versioning & freshness**

- Every match the UI explains references a **logical job (and profile) snapshot** — **job_version** (or equivalent) is the **join key** between listings, Why, analytics, and disputes.
- **Material edits** → indexing states the UI must show (**queued / ready / failed**) before Morgan trusts shortlist freshness; **Morgan “refresh matches”** (or auto-refresh) only after **ready** where product specifies.

**Fusion = multi-signal Why, not one magic score**

- Rank is a **composite** of retrievable factors; UI surfaces **factor buckets** (e.g. lexical overlap, semantic neighbors, structured field match) — **avoid** a single hero number as “truth” unless PRD explicitly calibrates it.
- **Boost / sponsored** is a **separate channel** in the model: always **labeled** in lists, detail, and **Why** where policy exposes it.

**Degraded & fallback paths**

- When dense retrieval, fusion, or interpretive layers are impaired, API returns **explicit capability tier**; UI maps tiers to **honesty banner** variants + **reduced Why** (never fabricated precision).
- Design tokens treat **degraded** like **operational status**, not generic “error red” unless user action is blocked.

**Lineage & audit (trust)**

- User-visible outputs that claim grounding must be **joinable** internally to **retrieval path**, **representation** (which embedding / field set), and **model / template ids** where PRD requires — UX supplies **correlation affordances** (IDs in dispute intake, operator inspector props), not pretty lies.

**Operator config boundary**

- **Fusion weights, gates, flags** tunable without deploy — **Riley** tools; **Jordan/Morgan** do not get gamer knobs; any **material** change emits audit/changelog events that *may* surface in product per policy.

**Polling / refresh**

- Demo: **poll-first** for **reindex** and **match refresh** is acceptable; loading states must not impersonate personalized Why while still on stale snapshot.

This subsection is the **bridge** between **design tokens + components** and the **legibility wedge** — if engineering changes snapshot or fusion semantics, **UX and tokens update with it** so the story stays honest.

## Signature interaction

### 2.1 Defining experience

**Parent philosophy — inspectability:** Clearlane's defining idea is that users can **inspect the artifact** before committing — a **shown match** or a **published job snapshot** — instead of trusting a black box. **Why** is the **UI handle** for inspect on the candidate side; **indexing + job_version truth** is the inspect handle on the employer side. One philosophy, **two primary gestures**.

**Pull-quotes (story test):**

- **Jordan:** *“It didn’t just ‘recommend’ — it **pointed at evidence**.”*  
- **Morgan:** *“Applicants weren’t chasing a **mirage posting** — I could see when **my version** was **live** for matching.”*

**Bar-friendly version:** *“I can **open the Why** and see **real reasons** for a match — and if it’s BS, I don’t have to fight the app. When I post, it doesn’t **ghost-change** under people.”*

**Product-defining beat:** the **legible match moment** (inspect → trust or challenge → apply) **and** the **legible publish moment** (edit → honest index → triage with labels). If both feel excellent, the wedge is real; everything else is elaboration.

**Dual headline (two-core truth):**

- **Jordan:** **Scan → inspect (Why) → commit** (apply / save / pass / mismatch).  
- **Morgan:** **NL draft → structured post → publish → indexing **ready** → review applicants with honest labels.**

### 2.2 User mental model

**Inherited model:** feeds = **opaque relevance** + suspicion of **pay-to-play** + helplessness when rankings feel wrong.

**Clearlane shift:** outcomes are **inspectable** and tied to a **version snapshot**; factors may span **lexical**, **semantic**, **structured**, and **boost** channels, with **honest labeling** of what family mattered. **AI-off** is **less capability by design**, not “broken.”

**Design frictions:** over-reading Why (wall of proof), ignoring Why (theater), and **generic mismatch** fatigue — mitigated by **short default Why**, **progressive depth**, and **prefilled dispute** context.

### 2.3 Success criteria

- **Glance:** user sees **organic vs paid placement** and **personalized vs AI-off capability** without hunting.  
- **Seconds:** default Why is readable in **~10–30s** for MVP (tunable), not minutes.  
- **Dignity:** wrong Why → **mismatch** in **one tap** with **surfaced signals/correlation** attached.  
- **Morgan truth:** after material edit, indexing reaches **ready** or **fails loudly** — no silent rerank story.  
- **Degraded honesty:** banner + reduced factors **before** fake confidence.  
- **Joinable demo:** every grounded Why shown traces to **lineage** in operator tooling (real or fixture-documented).  
- **Closure (one calm line, not toast spam):** after **apply** or after **publish/index ready**, a single **narrative snap** ties the action to the **snapshot/world** they’re in (e.g. matches reflect **this job version**) — **no confetti**, optional dismissible.

### 2.4 Novel vs established patterns

**Established patterns borrowed:** card + list scan, expand/collapse disclosure, badges/chips, status timelines, mobile **apply dock**.

**Novel combination (wedge):** **inspectable multi-factor Why** + **orthogonal boost truth** + **version-aware freshness** on the **same object** users apply to — uncommon as one coherent consumer experience; needs **light teaching** (onboarding + public “how it works”), not a tutorial wall.

**Teaching strategy:** repeat the **same disclosure contract** (Core UX); **assist-not-decide** copy on hiring to block **auto-reject** misread.

### 2.5 Experience mechanics

**Jordan — inspect → act**

1. **Initiation:** browse For you, directory, or saved search; chips show **boost vs organic**.  
2. **Interaction:** tap **Why** — short grounded factor families; interpretive layer only when **labeled** and policy allows.  
3. **Feedback:** capability tier honest (**full / reduced / degraded**); freshness/version cues per policy.  
4. **Commitment:** **Apply** (or save) **always reachable** in parallel with **Mismatch** (prefilled).  
5. **Completion:** apply or dispute created with **correlation id**; **optional** calm **closure line** anchoring snapshot; **AI-off** preserves directory path.

**Morgan — inspect publish truth → triage**

1. **Initiation:** NL → editable structured draft.  
2. **Interaction:** publish / material edit → **indexing** UI.  
3. **Feedback:** **queued → ready / failed** + retry/support; **refresh matches** when **ready** per policy.  
4. **Commitment:** applicants show **placement labels**; triage **assist-not-decide**.  
5. **Completion:** **closure line** confirms **which version** applicants matched against; shortlist matches **lived reality** of the post.

**Shared system edge:** impaired retrieval → **honesty banner** wins over **performative loading** that implies full personalization.

## Visual Design Foundation

### Brand & reference stance

- **Palette inspiration:** **crimson + gray + white** — energetic, high-contrast **marketplace** energy (stakeholder direction: *Alabama-inspired crimson*). **Clearlane uses its own identity:** **no third‑party university, sports, or marketplace logos**; create original marks and patterns for this product.
- **Peer *feel* (not clone):** aim for **gig-marketplace readability** in the vein of **Fiverr / Upwork** — **independent job cards**, breathable layout, **seller/buyer clarity** — **not** the dense **Indeed / LinkedIn** “corporate feed + narrow rows” archetype. Cards are the **primary discovery unit**; tables stay **mostly on employer pipeline / ops**, not the main browse experience for Jordan.

### Color System

**Base palette (token names illustrative — tune in design tool):**

| Token | Suggested hue | Role |
|--------|----------------|------|
| **brand-crimson** | ~`#9E1B32`–`#A51C30` range (tune to contrast passes) | **Primary CTA**, key links, small brand flourishes — **sparingly** so cards stay clean |
| **brand-crimson-muted** | ~15–25% tint of crimson on white | Hover/secondary emphasis, **not** body text |
| **white** | `#FAFAFA` or true white surfaces | Card surfaces, page ground (choose one system-wide) |
| **gray-900 → gray-100** | neutral **cool-warm** grays | Text hierarchy, borders, subdued chrome |

**Rules (party-hardened + trust):**

1. **Boost / sponsored never competes with Apply:** **maximum visual energy of paid placement ≤ secondary emphasis**, never **CTA luminance/saturation**. If PM asks to “make boost pop,” use **pattern** (outline, dashed rule, icon) — **not** brighter than **brand-crimson** primary.
2. **Pending work ≠ capability loss:** **indexing pending** = **cool / informational** (blue-gray family); **degraded / honesty banner** = **warm neutral or deep amber band** — users must not read “still working” as “broken.”
3. **Honest ≠ punishment:** **degraded** pairs with **neutral-warm** treatment; reserve **danger red** for blocked / failed actions — not for “we’re being honest you have less signal.”

**Semantic mapping:**

- **organic / default** — outline or soft gray chip.  
- **boost / sponsored** — **amber outline + label text** (or hatch in addition to color); **never brand-crimson fill** for paid.  
- **indexing: pending** — cool informational.  
- **indexing: ready** — positive terminal (text + icon; green OK if AA paired).  
- **indexing: failed** — error + explicit retry/support.  
- **focus-ring** — high-contrast; don’t rely on crimson alone if it fails on crimson buttons (use offset outline).

**Contrast:** **WCAG 2.1 AA** for body and **UI labels**; **meta labels** (chips, table headers) need a **documented minimum contrast** (e.g. **≥4.5:1** on body-scale meta — adjust if large text) — avoid “gray-500 hope.”

### Typography System

**Tone:** **marketplace-modern** — friendly-professional like **Fiverr/Upwork**, not enterprise **LinkedIn** austerity.

**Recommended stack:**

- **Primary:** **IBM Plex Sans** (variable if available) — **trustworthy infrastructure** feel + **tabular figures** for Morgan metrics/tables. **Inter** or **Source Sans 3** acceptable if team standardizes otherwise.
- **Marketing / display (optional):** separate display face for landing only — **not required** for product demo.

**Scale:** modular ~1.2–1.25; **job card title** one step above body; **buyers/sellers** scan titles fast — **weight contrast** over size inflation.

**Density:** **Jordan cards** = comfortable line height; **Morgan tables** = tighter leading **same family**, enabling Plex tabular nums.

### Layout, spacing & card pattern

**Base grid:** **4px**, steps **8 / 12 / 16 / 24 / 32**.

**Marketplace browse (Jordan):**

- **Independent cards** — generous padding, clear **title + budget/signal + org + actions**; optional **media/avatar** per card pattern (like gig listings), **not** single-line results.
- **Grid:** responsive **1 col mobile → 2–3 col tablet/desktop** where width allows; maintain **card corner radius** consistent (e.g. **10–12px** for marketplace softness vs sharp enterprise tables).
- **Why** opens **in-card expansion**, **drawer**, or **modal** — must **not** turn the grid into an Indeed list.

**Employer / Riley:**

- **Tables** for pipeline and queues — **border-forward**, optional zebra **very subtle**; **sticky** primary column.

**Elevation:** **soft shadow on cards only**; keep chrome **flat** for calm trust.

### Microcopy & banner convention (pairs with color)

- **Consistent lead-in** for capability banners — e.g. **`Status:`** for indexing lifecycle, **`Capability:`** for degraded retrieval — avoids five synonyms that read like five disasters (support + UX align).
- First line of **mismatch** flows **names the disconnect** (see Desired Emotional Response) — color follows **severity**, copy leads.

### Accessibility considerations

- **WCAG 2.1 AA** intent on primary paths; **keyboard** for card focus, Why disclosure, apply dock.  
- **Color alone:** boost, indexing, degraded use **icon + text + pattern** where feasible.  
- **`prefers-reduced-motion`:** respect; no celebratory motion on honesty states.  
- **Touch:** **≥44px** targets on candidate primary actions.

### Token delivery

Mirror names in code: e.g. `--color-brand-crimson`, `--color-placement-boost`, `--color-status-index-pending`, `--color-capability-degraded` — **no ad hoc hex** in one-off components.

## Design Direction Decision

### Design directions explored

1. **D1 — Crimson marketplace** — Light gray field, white **standalone job cards**, **crimson** primary CTA; **organic** vs **sponsored** chips; **Fiverr/Upwork-class** browse (not Indeed single-line feeds).  
2. **D2 — Contrast nav** — Dark top bar, light cards.  
3. **D3 — Soft lift cards** — Low-border, elevated cards; neutral wordmark; crimson on primary actions — treat as **token tuning** on **D1**, not a separate product.  
4. **D4 — Sidebar browse** — Filter rail + card grid for taxonomy-heavy discovery; **collapse** on narrow viewports.  
5. **D5 — Crimson app bar** — Full **crimson** chrome; white cards — **optional theme flag** with strict **link/focus contrast**.  
6. **D6 — Spacious editorial cards** — Larger type and padding; **comfort** density preset.

**Interactive reference (local):** `BMAD-output/planning-artifacts/ux-design-directions.html`

### Chosen direction

**Canonical:** **D1 — Crimson marketplace** — aligns with **crimson / gray / white**, **card-first postings**, gig-marketplace **feel**, and **boost visually subordinate** to **Apply**.

**Theme flags (party synthesis):**

| Flag | Purpose |
|------|---------|
| **Topbar** `light` (default) · `crimson` (**D5**) | Stronger school-color presence in chrome — **ship only if** WCAG contrast and focus states pass on bar links. |
| **Density** `standard` (**D1**) · `comfort` (**D6**) | Same **JobCard** primitive; spacing preset only. |
| **Browse layout** `grid` (default) · `rail+grid` (**D4**) | Filters in a **left rail** when needed; **not** a second visual language — mobile **bottom sheet / drawer** for filters. |

**Deprioritized for Jordan default:** **D2** dark topbar — perceived **enterprise ATS**; may **revisit** for **Morgan/Riley** dense admin if it speeds scannability there.

### Design rationale

- **One spine, few toggles** — avoids six parallel design systems; demo and roadmap stay maintainable.  
- **Cards = inspectable job units** — supports **Signature interaction** and **version** story without row-density confusion.  
- **Crimson stays an accent** — marketplace shelves stay **neutral**; sponsored lane stays **amber/outline** per Visual Foundation.

### Implementation approach

- Default Storybook / Figma to **D1** + `standard` density + `light` topbar.  
- Add theme props: `topbarVariant`, `cardDensity`, `browseLayout` — no forked components.  
- **D3**: shadow/radius tokens only.  
- **D5**: gated behind `topbarVariant="crimson"` + a11y checklist.  
- **D4**: layout route or grid area — filters are **not** a permanent competitor to card independence on mobile.

## User Journey Flows

Flows extend **User Journeys** in the PRD — same stories, **screen-level mechanics** and **recovery**. Visual shell: **D1 card marketplace** (optional filter rail).

### Jordan — Discover → Why → apply (happy path)

**Goal:** Relevant gig, **trusted Why**, low-friction apply.

```mermaid
flowchart TD
  A[Land: For you / Directory / Saved search] --> B[Scan card grid — organic and boost chips visible]
  B --> C{Tapped role?}
  C -->|Card| D[Job detail sheet or full page]
  D --> E[Tap Why am I seeing this?]
  E --> F[Default: short grounded factors — expand optional]
  F --> G{Trust sufficient?}
  G -->|Yes| H[Tap Apply — dock stays visible on mobile]
  H --> I[Application form / confirm — assist optional]
  I --> J[Calm closure line: matches this job version]
  G -->|No| K[Tap Pass or Save]
```

**Optimizations:** **Apply** never hidden behind expanded Why; **Why** loads **progressive**; **boost** never styled like primary CTA.

### Jordan — Wrong Why → mismatch → dignity

**Goal:** Recover trust without generic tickets.

```mermaid
flowchart TD
  A[Open Why on result] --> B{Sensibly wrong?}
  B -->|Yes| C[Tap This does not match / Mismatch]
  C --> D[Intake: disconnect named plus prefilled signals and correlation id]
  D --> E[Submit — human queue]
  E --> F[Tracked state — not silent drop]
  B -->|System degraded| G[Honesty banner: Capability reduced]
  G --> H[Reduced Why or status-only — no fabricated factors]
```

**Optimizations:** First line **names harm**; **no** user-blame tone; **degraded** ≠ **error red** unless blocking.

### Morgan — NL draft → publish → indexing truth → triage

**Goal:** Structured post live; applicants match **declared version**.

```mermaid
flowchart TD
  A[Start NL job intent] --> B[Structured fields — edit in place plus assist optional]
  B --> C[Publish]
  C --> D[Status: Queued to Ready or Failed]
  D -->|Failed| E[Retry / support — honest stale policy]
  D -->|Ready| F[Calm closure: matches use this version]
  F --> G[Applicant table — boost and organic labels]
  G --> H[Assist-only triage — no auto-reject UX]
```

**Optimizations:** **Indexing** is a **first-class** status surface; **refresh matches** only when **Ready** (per product rules).

### Riley — Typed dispute → evidence → action (demo scope)

**Goal:** Operator can act from **lineage**, not vibes.

```mermaid
flowchart TD
  A[Intake: dispute type plus correlation] --> B[Evidence packet: surfaced factors and paths]
  B --> C{Root cause cluster?}
  C -->|Config| D[Adjust tunables — audit event]
  C -->|Engine or Profile| E[Route to eng or profile fix playbook]
  C -->|User comms| F[Proportional reply — honest limits]
```

**Optimizations:** **Types** not free text only; join keys visible for **demo** script.

### Journey patterns

- **Entry → inspect → commit** — Jordan **Why** and Morgan **index status** share **inspectability** DNA.  
- **Honesty states** — `Status:` (indexing) vs `Capability:` (degraded) banners; same component family.  
- **Chips** — **organic / sponsored / AI-off context** reused on cards, detail, tables.  
- **Closure line** — one calm sentence after **apply** or **index ready** tying to **snapshot or version** (Signature interaction).  
- **Recovery before rage** — **mismatch** and **failed reindex** always offer **next action**.

### Flow optimization principles

1. **Minimize steps to first inspect** — Why or indexing visible without deep navigation.  
2. **Never gate primary action on explanatory loading** — apply and publish stay reachable.  
3. **Progressive depth only** — default surfaces stay **glanceable** (about 10–30s read target for Why).  
4. **Honest degradation** — prefer **visible capability downgrade** over silent wrong precision.  
5. **Cross-surface vocabulary** — same words for boost, organic, ready, degraded everywhere (tech writer plus token rule).

## Component Strategy

### Design system components (foundation)

Use **Radix**-class primitives / **shadcn-style** compositions for: **Button**, **Input**, **Textarea**, **Select**, **Checkbox**, **Switch** (AI-off), **Dialog** / **Sheet**, **DropdownMenu**, **Tabs**, **Tooltip**, **Toast** (sparingly), **ScrollArea**, **Separator**, **Skeleton** (never substitute for **empty or degraded Why truth** — use **honest capability states**), **Table** primitives, **Form** plus validation patterns.

**Rule:** compose; **do not** fork Radix **disclosure** behavior — **one** collapsible primitive family.

### Shared contracts (party-hardened)

- **`CapabilityContext` (or API-equivalent)** — normalized object for **personalization mode**, **degraded tier**, **indexing state**, and related flags. Consumed by **`WhyPanel`**, **`HonestyBanner`**, and other trust surfaces so **“degraded”** logic is **not** reimplemented per component.

### Custom / composite components (Clearlane-specific)

#### `JobCard`

- **Purpose:** Primary **Jordan** discovery unit (**D1**); title, org, compensation teaser, skill chips, **organic vs sponsored**, **Why** affordance, **Apply**.  
- **Anatomy (scan path):** optional media · **title + meta** · **placement / sponsored row** (**below title, above skill chips** — gig-marketplace scan) · chip row · actions (**Apply** never visually weaker than **sponsored**).  
- **States:** default · hover · focus · list skeleton **only** for card shell · archived.  
- **Variants:** `density: standard | comfort`; slot for **rail** layout.  
- **A11y:** focusable card/link pattern; **Apply** is explicit **button**; chips not color-only.

#### `WhyPanel`

- **Purpose:** **Signature inspect** — grounded factors; optional **interpretive** layer **labeled**. Shares **disclosure mechanics** with lighter dispute context where appropriate, but **dispute** flows may use **heavier** chrome — curiosity vs **accountability** should **feel** different.  
- **States:** loading **honest** · full · **reduced** · **degraded** · expand/collapse.  
- **A11y:** `aria-expanded`, keyboard expand, headings not fake buttons.

#### `HonestyBanner`

- **Purpose:** **`Status:`** (indexing) vs **`Capability:`** (degraded retrieval).  
- **Variants:** info · warning-capability · error-blocking; **degraded** is **not** punitive styling.

#### `IndexingStatus`

- **Purpose:** **Queued / Ready / Failed** for **job_version** lifecycle. **Subscribes to the same client state / events** as **`NLStructuredJobComposer`** (publish and material edits emit **version + indexing** updates as **first-class state**, not buried side effects).  
- **Surfaces:** composer, job header, employer dashboard.

#### `PlacementChip` / `PlacementLegend`

- **Purpose:** **Organic**, **sponsored** — **luminance rule** vs **Apply** (Visual Foundation). Optional **why labeled** micro-affordance for Morgan.

#### `MismatchSheet` (**Phase 1 = sheet only**)

- **Purpose:** Prefilled dispute; **line 1 names disconnect**. **Do not** parallel a **wizard** in MVP — one surface; grow later if needed.  
- **Output:** correlation id, typed category.

#### `ApplyDock` (mobile)

- **Purpose:** Sticky **Apply** plus secondary actions.  
- **Stacking rule:** **must not obscure the first line** of a **`Capability:`** / honesty banner — document **z-index + safe-area / padding** so trust text remains visible (party: trust beats thumb dock).

#### `ApplicantRow` / `ApplicantTable`

- **Purpose:** Morgan triage with **placement** column. **`ApplicantRow` props / interface stay stable** regardless of **TanStack Table vs MUI Data Grid** (spike decision).  
- **A11y:** sortable headers keyboard; expandable **lineage** row for demo.

#### `LineagePanel` (formerly “inspector”)

- **Purpose:** Read-only join keys, retrieval path, model/embed ids — **`mode: operator | demo_fixture`**. Avoid “inspector” naming sprawl in code review.  
- **Boundary:** not Jordan default.

#### `NLStructuredJobComposer`

- **Purpose:** NL → structured fields, inline edit, assist hooks, **publish**. Emits **versioning + indexing** state machine updates consumed by **`IndexingStatus`** and **closure** copy.

### Component implementation strategy

- **Tokens first** — all composites use **Visual Design Foundation** semantics.  
- **Storybook:** default, **degraded**, **sponsored**, **failed index**, **keyboard-only** stories per trust component.  
- **Single context:** **`CapabilityContext`** (or shared hook) wires **Why + banners + dock stacking rules** where applicable.

### Test & contract hooks (party QA)

- **`CapabilityContext` mapper** — unit-test **pure mapping** from API DTO → UI props once; trust components stay **thin**.  
- **Why tier matrix** — **Storybook / tests** cover combinations: full · reduced · degraded · loading-honest; **degraded** must **not** imply unavailable signals (e.g. no fabricated lexical “proof” when tier forbids).  
- **`JobCard` anatomy** — snapshot or structural test: **placement / sponsored row** sits **below title, above** skill chips — catches **economics UX** regressions.  
- **`ApplyDock` × banner** — **Playwright** (or equivalent) on **small viewports + long `Capability:` copy** — first banner line **never** covered by dock (**z-index / safe-area**).  
- **Stable selectors** — `data-testid` (or agreed pattern) on **placement row**, **Why control**, **honesty banner** — avoid brittle CSS nth-child.  
- **`LineagePanel`** — **`demo_fixture`** mode **visually explicit** so stakeholders never confuse **fixture IDs** with **live lineage** claims.  
- **`MismatchSheet`** — one **E2E happy path** + **blocked submit** when offline / invalid — shallow but **real**.  
- **`prefers-reduced-motion`** — no **decorative shimmer** on **Why** “loading”; prefer **honest status** or **static** skeleton policy per Desired Emotional Response.

### Implementation roadmap

**Phase 1 — Golden path (demo)**

1. `JobCard` + grid · 2. `WhyPanel` · 3. `HonestyBanner` + `IndexingStatus` · 4. `PlacementChip` · 5. `ApplyDock` + apply shell · 6. `NLStructuredJobComposer` (+ shared indexing state) · 7. `ApplicantTable` · 8. `MismatchSheet` (sheet only).

**Phase 2 — Trust scale**

`LineagePanel`, Riley queue depth, saved search shell, audit export UX.

**Phase 3 — Layout / theme flags**

`browseLayout=rail+grid`, `topbarVariant=crimson`, **comfort** density — configuration only.

## UX Consistency Patterns

### Copy glossary — user-facing ↔ engineering (party)

**Rule:** one **canonical customer term** per concept; engineering enums / API names **map** in docs and i18n — **not** five synonyms in UI.

| Customer-facing term (default EN) | Meaning | Notes |
|-----------------------------------|---------|--------|
| **Organic** | Not paid placement for visibility | Pair with chip visuals |
| **Sponsored** *(MVP canonical)* | Paid or boosted surfacing | **Do not** also ship **“Promoted”** in the same product pass — **one** customer term, **one** chip string; localize via **keys**, not ad hoc synonyms. **Never** implies “best match.” |
| **Personalized** | AI-assisted / vector path allowed | Vs **AI-off** |
| **Directory / Browse** | Non-personalized path | Honest capability |
| **AI-off** | User-disabled personalized assist | Same as PRD |
| **Indexing: Queued** | Job change processing | Cool informational |
| **Indexing: Ready** | Matches use this snapshot | Pair with **closure** template |
| **Indexing: Failed** | Could not update index | Actionable |
| **Reduced matches / explanation** | Intentionally less detail | Not “error” |
| **Matching capability** | System capability down (degraded) | **Say what still works** (Alex) — e.g. semantic off without API key, dense disabled in ops, or consent-limited personalization |

**Internal-only:** engineers may use **`degraded`** in code — **user copy** prefers **matching capability**, **partial results**, or **reduced explanation** per tone guide.

**Closure line templates (Morgan / Jordan — minimal set):**

1. **Ready:** *“Matches reflect **Job v{version}**.”*  
2. **Queued / not yet Ready:** *“Applies may still reflect **Job v{previous_version}** until indexing is **Ready**.”* — avoids support lies when publish is fast (party).

Localize via **single string keys**; avoid **proliferating** literary variants.

**Chip copy — length:** target **≤ 22 chars** EN for **Sponsored / Organic** chips where possible (soft guideline); design **truncation + tooltip** for long locales — **pseudo-locale** (wide strings) in **Storybook**.

### Button hierarchy

| Level | Use | Visual |
|-------|-----|--------|
| **Primary** | One **dominant** action per surface (Apply, Publish, Submit dispute) | **Brand crimson** fill; high-contrast label |
| **Secondary** | Alternatives (Save draft, Pass, Back) | Outline / neutral; **never** compete with primary |
| **Tertiary** | Low-risk (Why, “Why labeled” link) | Ghost / text; **Why** never looks like **Apply** |
| **Destructive** | Irreversible deletes | **Modal + confirm** pattern |

**Rules:** **Boost/sponsored** = **chip**, not a button tier. **One crimson CTA** in a card’s action zone. **Density law (Caravaggio):** on **`JobCard`**, **loudest element = primary CTA**; metadata and chips **whisper**.

### Feedback patterns

| Kind | When | Pattern |
|------|------|---------|
| **Status (`Status:`)** | Indexing lifecycle | Cool informational; inline + optional banner |
| **Matching capability** (banner title) | Reduced explanation, semantic unavailable, etc. | Warm/neutral band; **max ~2 short sentences** in the banner body: **(1)** what’s limited **(2)** what still works; extra detail → **“Learn more”** link (party) |
| **Success** | Apply sent; index **Ready** | **Calm** inline or toast; prefer **closure template** over celebration |
| **Error (blocking)** | User cannot proceed | **Error** styling + next step; **no** fake success |
| **Info** | Neutral context | Compact callout |

**Trust rule (Alex):** **amber / honesty** when **the platform** is limited; **error red** when **the user is actually stopped**. Never **punish** users with **failure chrome** for **our** outage story.

### Form patterns

- **NL → structured:** fields always **editable**; inline validation on **material** fields.  
- **Mismatch:** **disconnect** in **first line**; prefilled signals.  
- **Errors:** field + summary; keyboard **jump to error**.  
- **Submit:** disabled with **reason** when dependencies unmet (e.g. indexing).

### Navigation patterns

- **Jordan:** **card grid** primary; **Discover / Messages / Profile**; **Apply dock** on detail.  
- **Morgan:** **composer + dashboard**; **applicants** from job.  
- **Riley:** **queue-first**; **LineagePanel** secondary.  
- **Deep links:** preserve **version** context in UI when policy allows.

### Modal, drawer, and overlay patterns

**Rule of thumb (party):** **answers questions** (e.g. **Why**) → **drawer** / **inline expand**; **commits harm** (delete org, irreversible) → **modal + explicit confirm**.

- **Why:** inline expand on card or **drawer** mobile; dismiss returns to **same scroll** position.  
- **Mismatch:** **sheet** Phase 1 — focus trap + escape.  
- **Lineage / ops:** modal or **side panel** desktop; **full-screen** slide tablet.  
- **No nested modals** on golden path.

### Empty, loading, and skeleton patterns

- **Empty feed:** one **primary** recovery (AI-off hint, saved search, complete profile).  
- **Card list:** skeleton for **card chrome** only; **Why** uses **honest status** copy — **no** fake factor bullets.  
- **Indexing:** calm **Queued** — **no** infinite shimmer.

### Search and filtering patterns

- **Default:** search + **card grid**.  
- **Rail (`D4`):** filters left on desktop; **drawer / bottom sheet** mobile.  
- **Filter echo:** **selected filters** appear as **removable chips** **above the grid** (or sticky bar) on **all breakpoints** — on **mobile**, **horizontal scroll** chip row + **Clear all**; **not** desktop-only (**party round 2**).  
- **Clear all** when any filter active.

### Additional patterns — placement & economics

- **Organic vs paid:** **one chip component** everywhere; Morgan **“why labeled”** affordance.  
- **Demo paywall:** **disabled** or **explain** — **no** fake payment success.

### Design system integration

Patterns bind to **Radix/shadcn** primitives + **Clearlane composites**; **tokens** only — **glossary** lives in **Storybook MDX** intro (Paige).

**i18n:** UI strings reference **message keys**, not hard-coded English in leaf components. Storybook includes a **pseudo-locale** (e.g. **`en-XA` / lengthened**) to stress layouts, chips, and banners before translation lands.

**`topbarVariant=crimson` (D5):** run a **contrast matrix** — **HonestyBanner** / **Status** treatments must remain **legible on crimson chrome**; do **not** assume default banner colors from **light** topbar contexts (party).

### Pattern-level accessibility

- **Primary action** first in **meaningful sequence** where appropriate.  
- **Why** disclosure keyboard-operable; **banner** content **before** dock in reading order when logically grouped.  
- **Tables:** sort/filter **keyboard** usable.

## Responsive Design & Accessibility

### Responsive strategy

| Tier | Primary users | Layout intent |
|------|----------------|---------------|
| **Mobile (Jordan)** | Candidates on phones | **Card grid** 1 col; **bottom primary nav** or compact header; **Apply dock** sticky; **Why** via **drawer** or inline expand; **filter echo** = horizontal chip scroller |
| **Tablet** | Mixed | **2-col card** browse where width allows; **employer tables:** **one MVP policy** — **either** (a) **table** with horizontal scroll + **sticky** first column **or** (b) **simplified applicant cards** — **no** illegible dense squish (**party**). **Rail filters:** **collapsible** on tablet — don’t **perma-shrink** the card grid. |
| **Desktop (Morgan / Riley)** | Employers, ops | **Composer + table** density; **rail** filters (`D4`); **side panel** for lineage; extra columns **progressive** (column chooser). |

**Principles:** **mobile-first CSS**; **no** desktop-only critical path for **apply** or **mismatch**; avoid **text below readable minimum** — prefer scroll / column hide / card simplification.

### Breakpoint strategy

**Default tokens (tune in code):**

| Name | Range | Typical layout shift |
|------|--------|----------------------|
| **xs** | 0–639px | 1-col cards; **full-width** dock; **sheet** filters |
| **sm** | 640–767px | 1–2 col cards; dock **safe-area** aware |
| **md** | 768–1023px | 2-col browse; **collapsible** filter rail |
| **lg** | 1024–1279px | 2–3 col cards; employer split views |
| **xl** | 1280px+ | 3-col browse max; dashboards breathe |

Use **`min-width`** media queries. **Sanity:** test **320px** minimum; optional **280px** pass where **gesture nav** consumes width (**party**).

### Accessibility strategy

**Target:** **WCAG 2.1 Level AA** on **primary** candidate + employer flows (PRD); **Riley** tools **AA where feasible** — **customer paths first**.

**Semantics & interaction (party — Tea):**

- **`Why` controls:** **native `<button>`** or equivalent with **`aria-expanded`** (and **`aria-controls`** where used) — **contract tests** required; **axe alone** insufficient vs **div soup**.  
- **Indexing / status updates:** `aria-live="polite"` (or region pattern) with **debounce / batching** — rapid **publish** retries must not **spam** screen readers.

**Focus & contrast:**

- **`:focus-visible`** rings on all custom controls; **tokens** must work when focus moves from **`topbarVariant=crimson`** surfaces to **white cards** — **no invisible focus** (**party — Sally**).  
- **Contrast:** body **≥ 4.5:1** normal; **≥ 3:1** large text; **UI / graphics** per AA; **chips / meta** per Visual Foundation minima.  
- **Touch:** **≥ 44×44px** primary actions on mobile.  
- **Motion:** respect **`prefers-reduced-motion`** — no decorative **shimmer** on **Why** loading.

**Placement signaling:** **organic vs sponsored** not **color-only** — text/icon/pattern as needed.

**Definition of Done (golden path — party — Alex):** **keyboard-only** walk of **Jordan + Morgan** demo scripts plus **one** screen reader **spot** on **Why** and **mismatch** (NVDA / VoiceOver per team) — **not** “stretch,” **ship gate** for trust UX.

### Testing strategy

**Responsive:** Chrome / Firefox / Safari / Edge (current −1 major, PRD); **real devices** for **dock × banner** overlap (see Component Strategy). **Pseudo-locale** stress (UX Patterns).

**Accessibility:** **axe** (or similar) on **CI** for **golden routes** **plus** **semantic contract** tests (**Why** disclosure). **Manual** keyboard audit each release candidate on **inspectability** flows. **Screen reader spot** per DoD. **D5** theme: **contrast + focus** matrix included in **release** checklist.

### Implementation guidelines

- Prefer **rem** / **%** / fluid type; **clamp** explainer **line length**.  
- **Responsive images** on cards; decorative **`alt=""`**.  
- **Never** disable browser zoom.  
- **Modal / sheet:** restore focus to trigger; **portals** respect **z-index** contract (**dock** vs **banner**).  
- Document **`CapabilityContext` → ARIA** mapping (expand regions, live regions) in **one** eng reference.

## UX design workflow completion

**BMAD Method — `create-ux-design`:** Steps **1–14** completed collaboratively **2026-03-25**. Specification is ready to drive wireframes, prototypes, implementation epics, and visual design. Supporting artifact: **`BMAD-output/planning-artifacts/ux-design-directions.html`** (interactive direction tabs). *(Optional `ux-color-themes.html` was not generated in this run.)*
