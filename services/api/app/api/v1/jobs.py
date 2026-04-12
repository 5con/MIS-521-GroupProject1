from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.deps import get_correlation_id, require_employer, verify_csrf
from app.domain.serializers import (
    application_payload,
    employer_applications_payload,
    job_payload,
)
from app.domain.services import advance_indexing, audit, notify, queue_job_version
from app.models import Application, Job, User
from app.schemas import ApplicationStatusUpdateRequest, AssistJobRequest, JobMutationRequest
from app.services.llm_assist import structure_job_from_prompt


router = APIRouter(prefix="/jobs", tags=["jobs"])


def get_job_for_user(db: Session, user: User, job_id: str) -> Job:
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Job not found"
        )
    if user.role != "operator" and job.organization_id != user.organization_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Job is outside your organization",
        )
    return job


@router.post("/assist/structure")
def assist_structure(
    payload: AssistJobRequest,
    _user: User = Depends(verify_csrf),
) -> dict:
    settings = get_settings()
    data = structure_job_from_prompt(
        payload.prompt,
        api_key=settings.openai_api_key,
        model=settings.openai_model,
    )
    return {"data": data}


@router.get("/me")
def employer_jobs(
    user: User = Depends(require_employer),
    db: Session = Depends(get_db),
) -> dict:
    advance_indexing(db)
    jobs = db.scalars(
        select(Job)
        .where(Job.organization_id == user.organization_id)
        .order_by(Job.updated_at.desc())
    ).all()
    return {"data": [job_payload(db, job) for job in jobs]}


@router.post("")
def create_job(
    payload: JobMutationRequest,
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    if user.role not in {"employer", "operator"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Employer access required"
        )
    job = Job(
        organization_id=user.organization_id,
        created_by_id=user.id,
        title=payload.title,
        summary=payload.summary,
        location=payload.location,
        remote=payload.remote,
        employment_type=payload.employment_type,
        compensation_min=payload.compensation_min,
        compensation_max=payload.compensation_max,
        skills=payload.skills,
        responsibilities=payload.responsibilities,
        requirements=payload.requirements,
        placement_type=payload.placement_type,
        status="draft",
        tier=user.tier,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return {"data": job_payload(db, job)}


@router.get("/{job_id}")
def get_job(
    job_id: str,
    user: User = Depends(require_employer),
    db: Session = Depends(get_db),
) -> dict:
    advance_indexing(db)
    job = get_job_for_user(db, user, job_id)
    return {"data": job_payload(db, job)}


@router.put("/{job_id}")
def update_job(
    job_id: str,
    payload: JobMutationRequest,
    correlation_id: str = Depends(get_correlation_id),
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    job = get_job_for_user(db, user, job_id)
    job.title = payload.title
    job.summary = payload.summary
    job.location = payload.location
    job.remote = payload.remote
    job.employment_type = payload.employment_type
    job.compensation_min = payload.compensation_min
    job.compensation_max = payload.compensation_max
    job.skills = payload.skills
    job.responsibilities = payload.responsibilities
    job.requirements = payload.requirements
    job.placement_type = payload.placement_type
    if job.status == "published":
        queue_job_version(db, job)
    db.add(job)
    db.commit()
    db.refresh(job)
    audit(
        db,
        user.id,
        "job.updated",
        "job",
        job.id,
        correlation_id,
        {"status": job.status},
    )
    return {"data": job_payload(db, job)}


@router.post("/{job_id}/publish")
def publish_job(
    job_id: str,
    correlation_id: str = Depends(get_correlation_id),
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    job = get_job_for_user(db, user, job_id)
    job.status = "published"
    queue_job_version(db, job)
    db.add(job)
    db.commit()
    db.refresh(job)
    audit(
        db,
        user.id,
        "job.published",
        "job",
        job.id,
        correlation_id,
        {"version": job.current_version_number},
    )
    return {"data": job_payload(db, job)}


@router.post("/{job_id}/unpublish")
def unpublish_job(
    job_id: str,
    correlation_id: str = Depends(get_correlation_id),
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    job = get_job_for_user(db, user, job_id)
    job.status = "unpublished"
    db.add(job)
    db.commit()
    db.refresh(job)
    audit(db, user.id, "job.unpublished", "job", job.id, correlation_id, {})
    return {"data": job_payload(db, job)}


@router.post("/{job_id}/retry-index")
def retry_index(
    job_id: str,
    correlation_id: str = Depends(get_correlation_id),
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    job = get_job_for_user(db, user, job_id)
    queue_job_version(db, job)
    db.add(job)
    db.commit()
    db.refresh(job)
    audit(
        db,
        user.id,
        "job.reindex_requested",
        "job",
        job.id,
        correlation_id,
        {"version": job.current_version_number},
    )
    return {"data": job_payload(db, job)}


@router.get("/{job_id}/applications")
def applications_for_job(
    job_id: str,
    user: User = Depends(require_employer),
    db: Session = Depends(get_db),
) -> dict:
    job = get_job_for_user(db, user, job_id)
    data = employer_applications_payload(db, job)
    db.commit()
    return {"data": data}


@router.patch("/{job_id}/applications/{application_id}")
def update_application_status(
    job_id: str,
    application_id: str,
    payload: ApplicationStatusUpdateRequest,
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    if payload.status not in {"accepted", "denied"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="status must be accepted or denied",
        )
    job = get_job_for_user(db, user, job_id)
    application = db.get(Application, application_id)
    if not application or application.job_id != job.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Application not found"
        )
    if application.withdrawn_at is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Application withdrawn"
        )
    application.status = payload.status
    db.add(application)
    db.commit()
    db.refresh(application)
    notify(
        db,
        application.candidate_id,
        f"Application update: {job.title}",
        f"Your application is now marked as {payload.status}.",
    )
    return {"data": application_payload(application)}
