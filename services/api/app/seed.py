from sqlalchemy import select
from sqlalchemy.orm import Session

from app.domain.services import ensure_subscription, queue_job_version, sync_job_version_to_vector_store
from app.models import (
    Application,
    CandidateProfile,
    Dispute,
    Job,
    Organization,
    User,
    utcnow,
)
from app.security import hash_password


def _ready_job_version(db: Session, job: Job) -> None:
    version = queue_job_version(db, job)
    version.indexing_status = "ready"
    version.indexed_at = utcnow()
    sync_job_version_to_vector_store(job, version)


def seed_demo_data(db: Session, default_password: str) -> None:
    if db.scalar(select(User).limit(1)):
        return

    org = Organization(
        name="Northstar Product Studio",
        summary="A small product studio hiring trusted freelance operators for growth-stage client work.",
        industry="Product development",
        location="Remote",
        tier="team",
    )
    org_harbor = Organization(
        name="HarborLine Logistics APIs",
        summary="Enterprise logistics and EDI integrations — mostly Java and on-prem adapters, not typical SaaS stacks.",
        industry="Logistics",
        location="Remote",
        tier="team",
    )
    org_lumen = Organization(
        name="Lumen Analytics Co",
        summary="Forecasting and BI for retail; heavy Python notebooks, Spark, and stakeholder decks.",
        industry="Data & analytics",
        location="Remote",
        tier="team",
    )
    org_sketchbox = Organization(
        name="Sketchbox Creative Collective",
        summary="Boutique motion and brand studio for product marketing teams.",
        industry="Creative",
        location="Remote",
        tier="team",
    )
    db.add_all([org, org_harbor, org_lumen, org_sketchbox])
    db.flush()

    employer = User(
        email="morgan@clearlane.dev",
        password_hash=hash_password(default_password),
        full_name="Morgan Brooks",
        role="employer",
        organization_id=org.id,
        tier="team",
    )
    employer_dana = User(
        email="dana@clearlane.dev",
        password_hash=hash_password(default_password),
        full_name="Dana Singh",
        role="employer",
        organization_id=org_harbor.id,
        tier="team",
    )
    employer_chris = User(
        email="chris@clearlane.dev",
        password_hash=hash_password(default_password),
        full_name="Chris Ibarra",
        role="employer",
        organization_id=org_lumen.id,
        tier="team",
    )
    employer_jamie = User(
        email="jamie@clearlane.dev",
        password_hash=hash_password(default_password),
        full_name="Jamie Foster",
        role="employer",
        organization_id=org_sketchbox.id,
        tier="team",
    )
    candidate = User(
        email="jordan@clearlane.dev",
        password_hash=hash_password(default_password),
        full_name="Jordan Reyes",
        role="candidate",
        tier="pro",
    )
    operator = User(
        email="riley@clearlane.dev",
        password_hash=hash_password(default_password),
        full_name="Riley Okafor",
        role="operator",
        tier="team",
    )
    cand_alex = User(
        email="alex@clearlane.dev",
        password_hash=hash_password(default_password),
        full_name="Alex Park",
        role="candidate",
        tier="pro",
    )
    cand_sam = User(
        email="sam@clearlane.dev",
        password_hash=hash_password(default_password),
        full_name="Sam Okonkwo",
        role="candidate",
        tier="pro",
    )
    cand_taylor = User(
        email="taylor@clearlane.dev",
        password_hash=hash_password(default_password),
        full_name="Taylor Chen",
        role="candidate",
        tier="pro",
    )
    cand_casey = User(
        email="casey@clearlane.dev",
        password_hash=hash_password(default_password),
        full_name="Casey Morales",
        role="candidate",
        tier="pro",
    )
    db.add_all(
        [
            employer,
            employer_dana,
            employer_chris,
            employer_jamie,
            candidate,
            operator,
            cand_alex,
            cand_sam,
            cand_taylor,
            cand_casey,
        ]
    )
    db.flush()

    profiles = [
        CandidateProfile(
            user_id=candidate.id,
            headline="Senior full-stack contractor focused on trust-heavy products",
            summary="I build React, TypeScript, Python, and data-rich products with strong UX and operational clarity.",
            skills=["React", "TypeScript", "Python", "FastAPI", "SQL", "UX Systems"],
            rate_min=85,
            rate_max=140,
            location="Remote",
            visibility="finalized",
            resume_text="Five years leading freelance delivery across full-stack web products and marketplace surfaces.",
            preferred_roles=["full-stack engineer", "staff engineer", "platform engineer"],
        ),
        CandidateProfile(
            user_id=cand_alex.id,
            headline="Search and ranking engineer — hybrid retrieval",
            summary="I tune lexical + dense retrieval, evaluation harnesses, and explainable ranking for marketplaces.",
            skills=["Python", "Search", "Information Retrieval", "Ranking", "SQL", "Data"],
            rate_min=100,
            rate_max=160,
            location="Remote",
            visibility="finalized",
            resume_text="Ex-BigTech search quality; shipped hybrid retrieval and offline eval loops for labor marketplaces.",
            preferred_roles=["search engineer", "ML engineer", "ranking engineer"],
        ),
        CandidateProfile(
            user_id=cand_sam.id,
            headline="Brand and campaign designer for B2B SaaS",
            summary="Visual systems, launch campaigns, and narrative design — not an engineer, but a strong partner to product.",
            skills=["Design", "Product", "Figma", "Brand", "Content"],
            rate_min=70,
            rate_max=110,
            location="Remote",
            visibility="finalized",
            resume_text="Led rebrands and GTM creative for three Series B SaaS companies.",
            preferred_roles=["brand designer", "creative director", "marketing designer"],
        ),
        CandidateProfile(
            user_id=cand_taylor.id,
            headline="Mid-level React engineer — discovery and growth surfaces",
            summary="TypeScript-first UI engineer shipping experiments, onboarding, and candidate-facing flows.",
            skills=["React", "TypeScript", "SQL", "Product"],
            rate_min=65,
            rate_max=105,
            location="Remote",
            visibility="finalized",
            resume_text="Three years on growth teams; strong React and design collaboration, lighter backend depth.",
            preferred_roles=["frontend engineer", "full-stack engineer", "product engineer"],
        ),
        CandidateProfile(
            user_id=cand_casey.id,
            headline="Backend Python contractor — APIs and data pipelines",
            summary="FastAPI services, Postgres, batch jobs, and pragmatic observability — minimal front-end work.",
            skills=["Python", "FastAPI", "SQL", "Data"],
            rate_min=80,
            rate_max=125,
            location="Remote",
            visibility="finalized",
            resume_text="Backend-heavy contractor; comfortable with marketplace APIs and search backends from the server side.",
            preferred_roles=["backend engineer", "platform engineer", "data engineer"],
        ),
    ]
    db.add_all(profiles)
    db.flush()

    jobs = [
        Job(
            organization_id=org.id,
            created_by_id=employer.id,
            title="Senior Full-Stack Freelancer for Match Experience",
            summary="Own a React + Python marketplace experience with visible recommendation reasons, indexing honesty, and trust tooling.",
            location="Remote",
            remote=True,
            employment_type="Contract",
            compensation_min=95,
            compensation_max=130,
            skills=["React", "TypeScript", "Python", "FastAPI", "Product Thinking"],
            responsibilities=[
                "Ship candidate discovery surfaces",
                "Improve ranking explanations",
                "Pair with trust ops on dispute workflows",
            ],
            requirements=[
                "5+ years shipping web products",
                "Strong TypeScript",
                "Backend API fluency",
            ],
            placement_type="organic",
            status="published",
        ),
        Job(
            organization_id=org.id,
            created_by_id=employer.id,
            title="Contract Search Engineer for Hybrid Retrieval",
            summary="Tune lexical and semantic retrieval for a labor marketplace while keeping explanations legible and defensible.",
            location="Remote",
            remote=True,
            employment_type="Contract",
            compensation_min=110,
            compensation_max=145,
            skills=["Python", "Search", "Information Retrieval", "Ranking", "SQL"],
            responsibilities=[
                "Own matching quality",
                "Improve reindex operations",
                "Partner on degraded-mode behavior",
            ],
            requirements=["IR experience", "Experiment design", "API collaboration"],
            placement_type="sponsored",
            status="published",
        ),
        Job(
            organization_id=org.id,
            created_by_id=employer.id,
            title="React Engineer — Trust & Safety Surfaces",
            summary="Build moderation queues, appeals UX, and transparent status for a freelance marketplace with dispute workflows.",
            location="Remote",
            remote=True,
            employment_type="Contract",
            compensation_min=90,
            compensation_max=125,
            skills=["React", "TypeScript", "Product", "Design", "UX Systems"],
            responsibilities=[
                "Ship trust-and-safety operator tooling",
                "Collaborate with legal on disclosure patterns",
                "Instrument flows for audit lineage",
            ],
            requirements=["Strong React", "Comfort with regulated-adjacent UX", "Clear documentation habits"],
            placement_type="organic",
            status="published",
        ),
        Job(
            organization_id=org.id,
            created_by_id=employer.id,
            title="Marketplace Frontend Contractor — Discovery UX",
            summary="Own search results, filters, and job detail experiences with emphasis on legible why-shown explanations.",
            location="Remote",
            remote=True,
            employment_type="Contract",
            compensation_min=85,
            compensation_max=120,
            skills=["React", "TypeScript", "Product", "Search", "Ranking"],
            responsibilities=[
                "Iterate discovery layouts with experiment discipline",
                "Partner with search on degraded modes",
                "Polish accessibility and performance",
            ],
            requirements=["React expertise", "Product sense", "Collaboration with data teams"],
            placement_type="organic",
            status="published",
        ),
        Job(
            organization_id=org.id,
            created_by_id=employer.id,
            title="Senior Ranking Engineer — Candidate Recommendations",
            summary="Blend dense and lexical signals for candidate-job matching; own offline metrics and production guardrails.",
            location="Remote",
            remote=True,
            employment_type="Contract",
            compensation_min=115,
            compensation_max=155,
            skills=["Python", "Ranking", "Data", "SQL", "Search"],
            responsibilities=[
                "Design and ship ranking experiments",
                "Coordinate with product on explanation copy",
                "Debug index drift with ops",
            ],
            requirements=["Strong Python", "Ranking or recsys background", "Statistical thinking"],
            placement_type="sponsored",
            status="published",
        ),
        Job(
            organization_id=org.id,
            created_by_id=employer.id,
            title="Brand Designer — Product Launch Campaigns",
            summary="Visual identity, landing pages, and campaign assets for a growing freelance platform — no engineering required.",
            location="Remote",
            remote=True,
            employment_type="Contract",
            compensation_min=70,
            compensation_max=100,
            skills=["Design", "Product", "Figma", "Content"],
            responsibilities=[
                "Own creative for seasonal campaigns",
                "Partner with marketing on messaging",
                "Deliver component-ready assets",
            ],
            requirements=["Strong portfolio", "B2B SaaS experience", "Fast iteration"],
            placement_type="organic",
            status="published",
        ),
        Job(
            organization_id=org.id,
            created_by_id=employer.id,
            title="Technical Writer — API & Trust Documentation",
            summary="Document public APIs, dispute policies, and how matching works for candidates and employers.",
            location="Remote",
            remote=True,
            employment_type="Contract",
            compensation_min=60,
            compensation_max=95,
            skills=["Product", "Design", "Content"],
            responsibilities=[
                "Maintain developer docs and OpenAPI examples",
                "Clarify assist-not-decide boundaries in copy",
                "Work with engineering on accuracy reviews",
            ],
            requirements=["Technical writing samples", "API familiarity", "Clarity under ambiguity"],
            placement_type="organic",
            status="published",
        ),
        Job(
            organization_id=org_harbor.id,
            created_by_id=employer_dana.id,
            title="Java Integration Engineer — AS2 / EDI Pipelines",
            summary="Maintain legacy AS2 endpoints and map 850/810 transactions; minimal React, heavy enterprise Java.",
            location="Remote",
            remote=True,
            employment_type="Contract",
            compensation_min=75,
            compensation_max=110,
            skills=["Java", "SQL", "Data", "XML"],
            responsibilities=[
                "Debug partner-specific EDI quirks",
                "Document mapping rules for auditors",
                "Coordinate cutovers with warehouse IT",
            ],
            requirements=["Java 8+", "EDI familiarity", "Patient with slow-moving stakeholders"],
            placement_type="organic",
            status="published",
        ),
        Job(
            organization_id=org_harbor.id,
            created_by_id=employer_dana.id,
            title="On-Call Support Engineer — WMS Tickets",
            summary="Tier-2 support for warehouse management tickets; scripting in Python okay but primary work is triage, not product UX.",
            location="Remote",
            remote=True,
            employment_type="Contract",
            compensation_min=55,
            compensation_max=85,
            skills=["Python", "SQL", "Data"],
            responsibilities=["Triage incidents", "Escalate to vendors", "Write runbooks"],
            requirements=["Support mindset", "SQL reads", "Comfort with ambiguity"],
            placement_type="sponsored",
            status="published",
        ),
        Job(
            organization_id=org_lumen.id,
            created_by_id=employer_chris.id,
            title="Analytics Engineer — dbt + Snowflake Retail Models",
            summary="Build trusted retail metrics layers; some overlap with SQL-heavy backend folks but light on product UI.",
            location="Remote",
            remote=True,
            employment_type="Contract",
            compensation_min=90,
            compensation_max=125,
            skills=["SQL", "Data", "Python", "Product"],
            responsibilities=[
                "Own core revenue models",
                "Partner with finance on definitions",
                "Instrument data quality checks",
            ],
            requirements=["dbt experience", "Retail or CPG helpful", "Stakeholder storytelling"],
            placement_type="organic",
            status="published",
        ),
        Job(
            organization_id=org_lumen.id,
            created_by_id=employer_chris.id,
            title="Junior Data Scientist — Demand Forecasting",
            summary="Time-series experiments in Python; great for candidates with Data+Python keywords but weak React match.",
            location="Remote",
            remote=True,
            employment_type="Contract",
            compensation_min=70,
            compensation_max=100,
            skills=["Python", "Data", "SQL", "Ranking"],
            responsibilities=[
                "Prototype forecast models",
                "Backtest against baselines",
                "Present tradeoffs to PMs",
            ],
            requirements=["Statistics basics", "Python", "Clear writeups"],
            placement_type="organic",
            status="published",
        ),
        Job(
            organization_id=org_sketchbox.id,
            created_by_id=employer_jamie.id,
            title="Motion Designer — SaaS Product Films",
            summary="Short loops for feature launches in After Effects; strong match for brand designers, weak for pure engineers.",
            location="Remote",
            remote=True,
            employment_type="Contract",
            compensation_min=65,
            compensation_max=95,
            skills=["Design", "Product", "Content", "Figma"],
            responsibilities=[
                "Storyboard micro-demos",
                "Hand off to marketing ops",
                "Keep component libraries on-brand",
            ],
            requirements=["Motion portfolio", "B2B SaaS", "Fast iteration"],
            placement_type="organic",
            status="published",
        ),
        Job(
            organization_id=org_sketchbox.id,
            created_by_id=employer_jamie.id,
            title="Illustrator — Editorial & Empty States",
            summary="Spot illustrations for docs and empty states; occasional collaboration with engineers but no shipping code required.",
            location="Remote",
            remote=True,
            employment_type="Contract",
            compensation_min=55,
            compensation_max=85,
            skills=["Design", "Content", "Figma", "Product"],
            responsibilities=[
                "Produce vector assets",
                "Align with design tokens",
                "Iterate from async feedback",
            ],
            requirements=["Portfolio with editorial work", "Comfort with async critique"],
            placement_type="sponsored",
            status="published",
        ),
        Job(
            organization_id=org_lumen.id,
            created_by_id=employer_chris.id,
            title="ML Engineer — Embeddings for Catalog Search",
            summary="Train and evaluate embedding models for catalog search; overlaps search+python tokens for IR folks, noisy for designers.",
            location="Remote",
            remote=True,
            employment_type="Contract",
            compensation_min=120,
            compensation_max=165,
            skills=["Python", "Search", "Ranking", "Data", "SQL"],
            responsibilities=[
                "Ship embedding refresh pipelines",
                "Partner with search on offline metrics",
                "Document failure cases",
            ],
            requirements=["PyTorch or similar", "IR background helpful", "Rigorous eval habits"],
            placement_type="sponsored",
            status="published",
        ),
    ]
    db.add_all(jobs)
    db.flush()
    for job in jobs:
        _ready_job_version(db, job)

    job_by_title = {j.title: j for j in jobs}
    j_fullstack = job_by_title["Senior Full-Stack Freelancer for Match Experience"]
    j_search = job_by_title["Contract Search Engineer for Hybrid Retrieval"]
    j_java_edi = job_by_title["Java Integration Engineer — AS2 / EDI Pipelines"]
    j_dbt = job_by_title["Analytics Engineer — dbt + Snowflake Retail Models"]
    j_motion = job_by_title["Motion Designer — SaaS Product Films"]
    j_ml_emb = job_by_title["ML Engineer — Embeddings for Catalog Search"]

    def latest_ready_version_id(job: Job) -> str:
        ready = [v for v in job.versions if v.indexing_status == "ready"]
        best = max(ready, key=lambda v: v.version_number)
        return best.id

    applications_spec = [
        (candidate, j_fullstack, "Strong match on React + Python + trust surfaces."),
        (cand_taylor, j_fullstack, "Excited about discovery UX and TypeScript-heavy stacks."),
        (cand_casey, j_fullstack, "Backend-heavy; comfortable pairing on FastAPI and data."),
        (cand_alex, j_fullstack, "Search background; want to learn more product-facing React."),
        (cand_sam, j_fullstack, "Offering design partnership for trust flows and marketing."),
        (cand_alex, j_search, "Deep IR and ranking experience; eager to own hybrid retrieval."),
        (cand_casey, j_search, "Python and data pipelines; supporting ranking infra from backend."),
        (cand_casey, j_dbt, "SQL-heavy backend; interested in analytics modeling."),
        (cand_sam, j_motion, "Brand systems + motion for launches."),
        (cand_taylor, j_java_edi, "Exploring backend-adjacent work — aware stack mismatch."),
        (cand_alex, j_ml_emb, "Search embeddings overlap; evaluating model-heavy role."),
    ]
    for cand_user, job, note in applications_spec:
        db.add(
            Application(
                job_id=job.id,
                job_version_id=latest_ready_version_id(job),
                candidate_id=cand_user.id,
                cover_note=note,
                status="submitted",
                source_label=job.placement_type,
            )
        )

    disputes_spec = [
        (
            candidate,
            j_search,
            "index_drift",
            "Organic score jumped after reindex; semantic neighbors no longer mention TypeScript.",
            "open",
            {"correlationId": "demo-seed-dispute-index-1", "seed": True},
        ),
        (
            cand_taylor,
            j_fullstack,
            "wrong_explanation",
            "Why panel over-weighted 'search' tokens from a one-line mention in the job summary.",
            "reviewing",
            {"correlationId": "demo-seed-dispute-why-2", "seed": True},
        ),
        (
            cand_alex,
            j_search,
            "fairness_concern",
            "Concern that sponsored placement label affects perceived match quality in the UI.",
            "resolved",
            {"correlationId": "demo-seed-dispute-fair-3", "seed": True},
        ),
        (
            cand_sam,
            j_motion,
            "wrong_explanation",
            "Assist summary implied I had motion credits I never listed — feels like hallucinated fit.",
            "open",
            {"correlationId": "demo-seed-dispute-motion-4", "seed": True},
        ),
        (
            cand_casey,
            j_java_edi,
            "index_drift",
            "After employer edited job, Java keywords dominated but my Python profile still ranked oddly high.",
            "reviewing",
            {"correlationId": "demo-seed-dispute-java-5", "seed": True},
        ),
        (
            candidate,
            j_ml_emb,
            "fairness_concern",
            "Sponsored ML role appears above organic full-stack matches I expected to see first.",
            "escalated",
            {"correlationId": "demo-seed-dispute-sponsor-6", "seed": True},
        ),
        (
            cand_alex,
            j_dbt,
            "wrong_explanation",
            "Factors cited 'SQL overlap' but role is analytics modeling — ranking feels lexically greedy.",
            "open",
            {"correlationId": "demo-seed-dispute-dbt-7", "seed": True},
        ),
        (
            cand_taylor,
            j_motion,
            "fairness_concern",
            "Worried illustration-heavy roles are mixed into engineering discovery without clearer gating.",
            "resolved",
            {"correlationId": "demo-seed-dispute-creative-8", "seed": True},
        ),
    ]
    for cand_user, job, category, summary, status, ctx in disputes_spec:
        db.add(
            Dispute(
                user_id=cand_user.id,
                job_id=job.id,
                retrieval_record_id=None,
                category=category,
                summary=summary,
                context=ctx,
                status=status,
                correlation_id=str(ctx.get("correlationId", "demo-seed")),
            )
        )

    for org_row in (org, org_harbor, org_lumen, org_sketchbox):
        ensure_subscription(db, "organization", org_row.id, "team")
    for u in (
        candidate,
        cand_alex,
        cand_sam,
        cand_taylor,
        cand_casey,
        operator,
    ):
        ensure_subscription(db, "user", u.id, "pro")
    db.commit()
