from __future__ import annotations

import re
from collections import Counter, defaultdict

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.adapters import get_vector_store
from app.config import get_settings
from app.models import (
    AppConfig,
    Application,
    CandidateProfile,
    Job,
    JobVersion,
    RetrievalRecord,
    User,
)


TOKEN_RE = re.compile(r"[a-z0-9+#.-]{2,}")


def tokenize(*parts: str) -> list[str]:
    tokens: list[str] = []
    for part in parts:
        tokens.extend(TOKEN_RE.findall(part.lower()))
    return tokens


def token_counter(*parts: str) -> Counter[str]:
    return Counter(tokenize(*parts))


def top_overlaps(left: Counter[str], right: Counter[str], limit: int = 4) -> list[str]:
    shared = left & right
    return [token for token, _count in shared.most_common(limit)]


def score_overlap(left: Counter[str], right: Counter[str]) -> float:
    if not left or not right:
        return 0.0
    shared = sum((left & right).values())
    total = max(sum(left.values()), sum(right.values()), 1)
    return round(shared / total, 3)


def _heuristic_why_narrative(job: Job, factors: list[dict], organic_score: float) -> dict:
    """Template interpretive line when LLM assist is off or fails; ties to grounded factors."""
    top = factors[:3]
    parts = [f"{f.get('label', 'Signal')}: {f.get('detail', '')}" for f in top if f.get("detail")]
    glue = " ".join(parts) if parts else ""
    strength = (
        "Strong organic alignment with your signals."
        if organic_score >= 0.45
        else "Moderate overlap — worth reading the full role."
        if organic_score >= 0.25
        else "Looser match; surfaced for catalog completeness or weak lexical overlap."
    )
    detail = f"{strength} {glue}".strip()
    if len(detail) > 560:
        detail = detail[:557] + "…"
    return {
        "label": "Summary (template)",
        "detail": detail or f"Published role: {job.title}.",
        "kind": "heuristic",
    }


def preferred_profile(user: User | None) -> CandidateProfile | None:
    if not user or not user.profile:
        return None
    return user.profile


def version_context(
    versions: list[JobVersion],
) -> tuple[JobVersion | None, JobVersion | None]:
    current = max(versions, key=lambda version: version.version_number, default=None)
    ready_versions = [
        version for version in versions if version.indexing_status == "ready"
    ]
    match_version = max(
        ready_versions, key=lambda version: version.version_number, default=None
    )
    return current, match_version


def capability_for(user: User | None, config: AppConfig) -> dict:
    settings = get_settings()
    mode = "browse"
    degraded_tier = "full"
    reasons: list[str] = []
    if user and user.ai_mode == "personalized" and user.consent_embeddings:
        mode = "personalized"
    elif user and user.ai_mode == "ai_off":
        mode = "ai_off"
    elif user:
        mode = "reduced"
        degraded_tier = "reduced"
        reasons.append("Embeddings are disabled by user consent settings.")

    if not config.dense_enabled:
        degraded_tier = "reduced"
        reasons.append(
            "Dense vectors are disabled in operator config; ranking uses lexical and structured signals only."
        )
    elif (
        user
        and user.ai_mode == "personalized"
        and user.consent_embeddings
        and not (settings.openai_api_key or "").strip()
    ):
        degraded_tier = "reduced"
        reasons.append(
            "Semantic similarity is unavailable: no OpenAI API key is configured on the server."
        )

    return {
        "personalizationMode": mode,
        "degradedTier": degraded_tier,
        "reasons": reasons,
    }


def _structured_score(
    profile: CandidateProfile | None, job: Job
) -> tuple[float, list[dict]]:
    if not profile:
        return 0.0, []

    factors: list[dict] = []
    score = 0.0
    if profile.location.lower() == job.location.lower() or (
        profile.location.lower() == "remote" and job.remote
    ):
        score += 0.5
        factors.append(
            {
                "label": "Location fit",
                "detail": f"{profile.location} matches {job.location}.",
            }
        )
    if profile.rate_min <= job.compensation_max:
        score += 0.5
        factors.append(
            {
                "label": "Rate fit",
                "detail": f"Your range overlaps the posted budget (${job.compensation_min}-{job.compensation_max}/hr).",
            }
        )
    return round(score, 3), factors


def _profile_semantic_query(profile: CandidateProfile) -> str:
    return " ".join(
        [
            profile.headline,
            profile.summary,
            " ".join(profile.skills),
            " ".join(profile.preferred_roles),
        ]
    ).strip()


def applicant_fit_for_job(
    job: Job,
    profile: CandidateProfile | None,
    match_version_id: str,
    config: AppConfig,
) -> tuple[float, list[str]]:
    """Deterministic fit score for employer applicant ranking (lexical + optional dense + structured)."""
    if not profile:
        return 0.0, ["No candidate profile"]

    job_tokens = token_counter(
        job.title, job.summary, " ".join(job.skills), " ".join(job.requirements)
    )
    profile_tokens = token_counter(
        profile.headline,
        profile.summary,
        " ".join(profile.skills),
        " ".join(profile.preferred_roles),
    )
    lexical_score = score_overlap(job_tokens, profile_tokens)
    semantic_score = 0.0
    factors: list[str] = []
    shared = top_overlaps(job_tokens, profile_tokens)
    if shared:
        factors.append(f"Shared signals: {', '.join(shared)}")

    if config.dense_enabled:
        store = get_vector_store()
        semantic_query = _profile_semantic_query(profile)
        settings = get_settings()
        query_embedding = None
        if (settings.openai_api_key or "").strip():
            from app.services.embeddings import embed_single

            query_embedding = embed_single(
                semantic_query or job.title,
                api_key=settings.openai_api_key,
                model=settings.openai_embedding_model,
            )
        semantic_score, neighbors = store.semantic_score(
            match_version_id,
            semantic_query or job.title,
            query_embedding=query_embedding,
        )
        if neighbors:
            factors.append(f"Dense overlap: {', '.join(neighbors)}")

    structured_score, structured_factors = _structured_score(profile, job)
    for item in structured_factors[:3]:
        factors.append(item.get("label", "Fit"))

    fit = round(
        (lexical_score * config.lexical_weight)
        + (semantic_score * config.semantic_weight)
        + (structured_score * config.structured_weight),
        3,
    )
    return fit, factors[:6]


def my_application_status(db: Session, user: User | None, job_id: str) -> str | None:
    if not user or user.role != "candidate":
        return None
    application = db.scalar(
        select(Application)
        .where(Application.job_id == job_id, Application.candidate_id == user.id)
        .order_by(Application.created_at.desc())
    )
    if not application:
        return "not_applied"
    if application.withdrawn_at:
        return "withdrawn"
    return application.status


def diversify_by_cluster(results: list[dict]) -> list[dict]:
    """Interleave top jobs across embedding clusters for broader discovery."""
    if len(results) < 2:
        return results
    buckets: dict[int, list[dict]] = defaultdict(list)
    for row in sorted(
        results, key=lambda x: x["scores"]["organic"], reverse=True
    ):
        cid = row.get("clusterId")
        key = cid if cid is not None else -1
        buckets[key].append(row)
    keys = sorted(
        buckets.keys(),
        key=lambda k: buckets[k][0]["scores"]["organic"] if buckets[k] else 0,
        reverse=True,
    )
    out: list[dict] = []
    while sum(len(buckets[k]) for k in keys) > 0:
        for k in keys:
            if buckets[k]:
                out.append(buckets[k].pop(0))
    return out


def build_match_result(
    db: Session,
    user: User | None,
    job: Job,
    current_version: JobVersion,
    match_version: JobVersion,
    config: AppConfig,
    correlation_id: str,
    query: str | None = None,
    query_embedding: list[float] | None = None,
) -> dict:
    profile = preferred_profile(user)
    capability = capability_for(user, config)

    job_tokens = token_counter(
        job.title, job.summary, " ".join(job.skills), " ".join(job.requirements)
    )
    query_tokens = token_counter(query or "")
    profile_tokens = token_counter(
        profile.headline if profile else "",
        profile.summary if profile else "",
        " ".join(profile.skills) if profile else "",
        " ".join(profile.preferred_roles) if profile else "",
    )

    lexical_source = query_tokens or profile_tokens or job_tokens
    lexical_score = score_overlap(job_tokens, lexical_source)
    semantic_score = 0.0
    factors: list[dict] = []
    vector_store = get_vector_store()

    shared_tokens = top_overlaps(job_tokens, profile_tokens or query_tokens)
    if (
        capability["personalizationMode"] == "personalized"
        and config.dense_enabled
        and profile
    ):
        semantic_query = " ".join(
            [
                profile.headline,
                profile.summary,
                " ".join(profile.skills),
                " ".join(profile.preferred_roles),
                query or "",
            ]
        ).strip() or (query or "") or job.title
        semantic_score, semantic_neighbors = vector_store.semantic_score(
            match_version.id,
            semantic_query,
            query_embedding=query_embedding,
        )
        if shared_tokens:
            factors.append(
                {
                    "label": "Skill overlap",
                    "detail": f"Shared signals: {', '.join(shared_tokens)}.",
                }
            )
        if semantic_neighbors:
            factors.append(
                {
                    "label": "Semantic neighbors",
                    "detail": f"Dense retrieval also lined up around {', '.join(semantic_neighbors)}.",
                }
            )
        if profile.preferred_roles:
            preferred = top_overlaps(
                job_tokens, token_counter(" ".join(profile.preferred_roles)), limit=2
            )
            if preferred:
                factors.append(
                    {
                        "label": "Role fit",
                        "detail": f"Close to your preferred roles: {', '.join(preferred)}.",
                    }
                )
    elif capability["personalizationMode"] == "ai_off":
        factors.append(
            {
                "label": "Directory browse",
                "detail": "Shown because it matches your filters and published catalog criteria.",
            }
        )
    else:
        factors.append(
            {
                "label": "Reduced explanation",
                "detail": "Personalized similarity is limited; ranking leans on lexical overlap.",
            }
        )

    structured_score, structured_factors = _structured_score(profile, job)
    factors.extend(structured_factors)

    deterministic_organic = round(
        (lexical_score * config.lexical_weight)
        + (semantic_score * config.semantic_weight)
        + (structured_score * config.structured_weight),
        3,
    )

    if not factors and shared_tokens:
        factors.append(
            {
                "label": "Signal overlap",
                "detail": f"Shared language around {', '.join(shared_tokens)}.",
            }
        )
    if not factors:
        factors.append(
            {
                "label": "Published fit",
                "detail": "This role is available in the active Clearlane marketplace and fits your current browse context.",
            }
        )

    narrative = _heuristic_why_narrative(job, factors, deterministic_organic)

    settings = get_settings()
    embedder_id = (
        settings.openai_embedding_model
        if config.dense_enabled and (settings.openai_api_key or "").strip()
        else (
            "dense-disabled"
            if not config.dense_enabled
            else "embedding-unconfigured"
        )
    )

    lineage = {
        "retrievalPath": "hybrid"
        if capability["personalizationMode"] == "personalized"
        else "directory",
        "rankerId": "clearlane-hybrid-v2",
        "embedderId": embedder_id,
        "vectorStore": vector_store.name,
        "jobVersion": match_version.version_number,
        "currentJobVersion": current_version.version_number,
        "deterministicOrganic": deterministic_organic,
        "llmFit": None,
    }

    record = RetrievalRecord(
        correlation_id=correlation_id,
        user_id=user.id if user else None,
        job_id=job.id,
        job_version_id=match_version.id,
        personalization_mode=capability["personalizationMode"],
        degraded_tier=capability["degradedTier"],
        lexical_score=lexical_score,
        semantic_score=semantic_score,
        organic_score=deterministic_organic,
        why_factors=factors,
        lineage=lineage,
    )
    db.add(record)
    db.flush()

    cluster_id = match_version.embedding_cluster
    return {
        "retrievalRecordId": record.id,
        "correlationId": correlation_id,
        "jobId": job.id,
        "jobVersion": match_version.version_number,
        "currentJobVersion": current_version.version_number,
        "clusterId": cluster_id,
        "title": job.title,
        "organization": job.organization.name,
        "summary": job.summary,
        "location": job.location,
        "remote": job.remote,
        "employmentType": job.employment_type,
        "compensation": {"min": job.compensation_min, "max": job.compensation_max},
        "skills": job.skills,
        "placement": job.placement_type,
        "indexing": {
            "status": current_version.indexing_status,
            "matchVersion": match_version.version_number,
            "currentVersion": current_version.version_number,
            "closureLine": (
                f"Matches reflect Job v{match_version.version_number}."
                if current_version.indexing_status == "ready"
                else f"Applies may still reflect Job v{match_version.version_number} until indexing is Ready."
            ),
        },
        "scores": {
            "organic": deterministic_organic,
            "deterministicOrganic": deterministic_organic,
            "llmFit": None,
            "lexical": lexical_score,
            "semantic": semantic_score,
            "structured": structured_score,
        },
        "capability": capability,
        "why": {
            "summary": factors[:2],
            "factors": factors,
            "narrative": narrative
            if config.explanation_mode != "grounded_only"
            else None,
        },
        "lineage": lineage,
        "myApplicationStatus": my_application_status(db, user, job.id),
    }


def discover_jobs(
    db: Session,
    user: User | None,
    config: AppConfig,
    correlation_id: str,
    query: str | None,
    location: str | None,
    remote_only: bool,
) -> list[dict]:
    statement = select(Job).where(Job.status == "published")
    jobs = db.scalars(statement).all()
    results: list[dict] = []

    profile = preferred_profile(user)
    query_embedding: list[float] | None = None
    settings = get_settings()
    if (
        profile
        and user
        and user.ai_mode == "personalized"
        and user.consent_embeddings
        and config.dense_enabled
        and (settings.openai_api_key or "").strip()
    ):
        from app.services.embeddings import embed_single

        sq = " ".join(
            [
                profile.headline,
                profile.summary,
                " ".join(profile.skills),
                " ".join(profile.preferred_roles),
                query or "",
            ]
        ).strip() or (query or "")
        if sq:
            query_embedding = embed_single(
                sq,
                api_key=settings.openai_api_key,
                model=settings.openai_embedding_model,
            )

    for job in jobs:
        current_version, match_version = version_context(job.versions)
        if not current_version or not match_version:
            continue
        if location and location.lower() not in job.location.lower():
            continue
        if remote_only and not job.remote:
            continue
        if query:
            haystack = " ".join(
                [job.title, job.summary, *job.skills, *job.requirements]
            ).lower()
            if query.lower() not in haystack and not set(tokenize(query)).intersection(
                set(tokenize(haystack))
            ):
                continue
        results.append(
            build_match_result(
                db,
                user,
                job,
                current_version,
                match_version,
                config,
                correlation_id,
                query=query,
                query_embedding=query_embedding,
            )
        )

    results.sort(key=lambda item: item["scores"]["organic"], reverse=True)
    return results


def finalize_discover_ranking(results: list[dict]) -> list[dict]:
    ordered = sorted(results, key=lambda x: x["scores"]["organic"], reverse=True)
    return diversify_by_cluster(ordered)


def sync_retrieval_records_after_llm(db: Session, results: list[dict]) -> None:
    for item in results:
        rid = item.get("retrievalRecordId")
        if not rid:
            continue
        rec = db.get(RetrievalRecord, rid)
        if not rec:
            continue
        scores = item.get("scores") or {}
        rec.organic_score = float(scores.get("organic", rec.organic_score))
        merged = {**(rec.lineage or {}), **(item.get("lineage") or {})}
        merged["deterministicOrganic"] = scores.get("deterministicOrganic")
        merged["llmFit"] = scores.get("llmFit")
        rec.lineage = merged
        db.add(rec)
