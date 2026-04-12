from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import require_user, verify_csrf
from app.domain.serializers import application_payload
from app.domain.services import notify
from app.matching import version_context
from app.models import Application, Job, User
from app.schemas import ApplicationCreateRequest


router = APIRouter(prefix="/applications", tags=["applications"])


@router.post("")
def create_application(
    payload: ApplicationCreateRequest,
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    if user.role != "candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Only candidates can apply"
        )
    job = db.get(Job, payload.job_id)
    if not job or job.status != "published":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Job not found"
        )
    _current_version, match_version = version_context(job.versions)
    if not match_version:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Job is not ready for applications yet",
        )
    existing = db.scalar(
        select(Application).where(
            Application.job_id == job.id,
            Application.candidate_id == user.id,
            Application.withdrawn_at.is_(None),
        )
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You already applied to this job",
        )
    application = Application(
        job_id=job.id,
        job_version_id=match_version.id,
        candidate_id=user.id,
        cover_note=payload.cover_note,
        source_label=payload.source_label,
    )
    db.add(application)
    db.commit()
    db.refresh(application)
    employer = db.get(User, job.created_by_id)
    if employer:
        notify(
            db,
            employer.id,
            f"New application for {job.title}",
            f"{user.full_name} applied against Job v{match_version.version_number}.",
        )
    return {"data": application_payload(application)}


@router.get("/me")
def my_applications(
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
) -> dict:
    applications = db.scalars(
        select(Application)
        .where(Application.candidate_id == user.id)
        .order_by(Application.created_at.desc())
    ).all()
    jobs = (
        {
            job.id: job
            for job in db.scalars(
                select(Job).where(Job.id.in_([item.job_id for item in applications]))
            ).all()
        }
        if applications
        else {}
    )
    return {
        "data": [
            {
                **application_payload(application),
                "job": {
                    "id": jobs[application.job_id].id,
                    "title": jobs[application.job_id].title,
                    "organization": jobs[application.job_id].organization.name,
                },
            }
            for application in applications
        ]
    }


@router.post("/{application_id}/withdraw")
def withdraw_application(
    application_id: str,
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    application = db.get(Application, application_id)
    if not application or application.candidate_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Application not found"
        )
    application.status = "withdrawn"
    from app.models import utcnow

    application.withdrawn_at = utcnow()
    db.add(application)
    db.commit()
    db.refresh(application)
    return {"data": application_payload(application)}
