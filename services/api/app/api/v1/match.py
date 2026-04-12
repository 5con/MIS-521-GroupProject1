from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.deps import get_correlation_id, get_current_user
from app.domain.services import advance_indexing, get_or_create_config
from app.matching import (
    build_match_result,
    discover_jobs,
    finalize_discover_ranking,
    preferred_profile,
    sync_retrieval_records_after_llm,
    version_context,
)
from app.models import Job, User
from app.services.embeddings import embed_single
from app.services.llm_assist import merge_discover_llm_fit, merge_why_narratives_llm


router = APIRouter(prefix="/discover", tags=["matching"])


def _viewer_context(user: User | None, profile) -> dict:
    return {
        "signedIn": bool(user),
        "role": user.role if user else None,
        "headline": profile.headline if profile else None,
        "summary": (profile.summary[:400] if profile and profile.summary else None),
        "skillsSample": (profile.skills[:6] if profile else []),
    }


@router.get("/jobs")
def discover(
    query: str | None = Query(default=None),
    location: str | None = Query(default=None),
    remote_only: bool = Query(default=False, alias="remoteOnly"),
    correlation_id: str = Depends(get_correlation_id),
    user: User | None = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    advance_indexing(db)
    config = get_or_create_config(db)
    results = discover_jobs(
        db, user, config, correlation_id, query, location, remote_only
    )
    settings = get_settings()
    profile = preferred_profile(user)
    viewer = _viewer_context(user, profile)
    merge_discover_llm_fit(
        results,
        viewer,
        config=config,
        api_key=settings.openai_api_key,
        model=settings.openai_model,
    )
    results = finalize_discover_ranking(results)
    sync_retrieval_records_after_llm(db, results)
    merge_why_narratives_llm(
        results,
        viewer,
        api_key=settings.openai_api_key,
        model=settings.openai_model,
    )
    db.commit()
    return {"data": {"correlationId": correlation_id, "items": results}}


@router.get("/jobs/{job_id}")
def discover_detail(
    job_id: str,
    correlation_id: str = Depends(get_correlation_id),
    user: User | None = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    advance_indexing(db)
    config = get_or_create_config(db)
    job = db.get(Job, job_id)
    if not job or job.status != "published":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Job not found"
        )
    current_version, match_version = version_context(job.versions)
    if not current_version or not match_version:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Job is not ready for discovery yet",
        )
    settings = get_settings()
    profile = preferred_profile(user)
    query_embedding = None
    if (
        profile
        and user
        and user.ai_mode == "personalized"
        and user.consent_embeddings
        and config.dense_enabled
        and (settings.openai_api_key or "").strip()
    ):
        sq = " ".join(
            [
                profile.headline,
                profile.summary,
                " ".join(profile.skills),
                " ".join(profile.preferred_roles),
            ]
        ).strip()
        if sq:
            query_embedding = embed_single(
                sq,
                api_key=settings.openai_api_key,
                model=settings.openai_embedding_model,
            )
    result = build_match_result(
        db,
        user,
        job,
        current_version,
        match_version,
        config,
        correlation_id,
        query_embedding=query_embedding,
    )
    viewer = _viewer_context(user, profile)
    merge_discover_llm_fit(
        [result],
        viewer,
        config=config,
        api_key=settings.openai_api_key,
        model=settings.openai_model,
    )
    sync_retrieval_records_after_llm(db, [result])
    merge_why_narratives_llm(
        [result],
        viewer,
        api_key=settings.openai_api_key,
        model=settings.openai_model,
    )
    db.commit()
    return {"data": result}
