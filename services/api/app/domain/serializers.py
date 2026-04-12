from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.domain.services import (
    current_job_version,
    ensure_subscription,
    get_or_create_config,
    plan_features,
)
from app.config import get_settings
from app.matching import applicant_fit_for_job
from app.services.llm_assist import merge_applicant_ai_fit_batch
from app.models import (
    ApiKey,
    Application,
    CandidateProfile,
    Dispute,
    Invoice,
    Job,
    Notification,
    SavedSearch,
    Subscription,
    User,
)


def subscription_payload(subscription: Subscription | None) -> dict:
    if not subscription:
        return {
            "planName": "free",
            "featureFlags": plan_features("free"),
            "status": "active",
        }
    return {
        "id": subscription.id,
        "planName": subscription.plan_name,
        "status": subscription.status,
        "featureFlags": subscription.feature_flags,
    }


def profile_payload(profile: CandidateProfile | None) -> dict:
    if not profile:
        return {
            "headline": "",
            "summary": "",
            "skills": [],
            "rateMin": 50,
            "rateMax": 100,
            "location": "Remote",
            "visibility": "draft",
            "resumeText": "",
            "preferredRoles": [],
        }
    return {
        "headline": profile.headline,
        "summary": profile.summary,
        "skills": profile.skills,
        "rateMin": profile.rate_min,
        "rateMax": profile.rate_max,
        "location": profile.location,
        "visibility": profile.visibility,
        "resumeText": profile.resume_text,
        "preferredRoles": profile.preferred_roles,
    }


def user_payload(db: Session, user: User, csrf_token: str | None = None) -> dict:
    account_type = "organization" if user.organization_id else "user"
    account_id = user.organization_id or user.id
    subscription = ensure_subscription(db, account_type, account_id, user.tier)
    payload = {
        "id": user.id,
        "email": user.email,
        "fullName": user.full_name,
        "role": user.role,
        "tier": user.tier,
        "aiMode": user.ai_mode,
        "consentEmbeddings": user.consent_embeddings,
        "organization": (
            {
                "id": user.organization.id,
                "name": user.organization.name,
                "summary": user.organization.summary,
                "industry": user.organization.industry,
                "location": user.organization.location,
            }
            if user.organization
            else None
        ),
        "profile": profile_payload(user.profile),
        "subscription": subscription_payload(subscription),
    }
    if csrf_token:
        payload["csrfToken"] = csrf_token
    return payload


def job_payload(db: Session, job: Job) -> dict:
    version = current_job_version(db, job)
    ready_version = None
    if version and version.indexing_status == "ready":
        ready_version = version
    elif version:
        ready_versions = [
            candidate
            for candidate in job.versions
            if candidate.indexing_status == "ready"
        ]
        ready_version = max(
            ready_versions, key=lambda item: item.version_number, default=None
        )
    return {
        "id": job.id,
        "title": job.title,
        "summary": job.summary,
        "location": job.location,
        "remote": job.remote,
        "employmentType": job.employment_type,
        "compensation": {"min": job.compensation_min, "max": job.compensation_max},
        "skills": job.skills,
        "responsibilities": job.responsibilities,
        "requirements": job.requirements,
        "status": job.status,
        "placement": job.placement_type,
        "organization": {"id": job.organization.id, "name": job.organization.name},
        "indexing": {
            "status": version.indexing_status if version else "not_started",
            "currentVersion": version.version_number if version else 0,
            "matchVersion": ready_version.version_number if ready_version else None,
            "closureLine": (
                f"Matches reflect Job v{ready_version.version_number}."
                if version and version.indexing_status == "ready" and ready_version
                else (
                    f"Applies may still reflect Job v{ready_version.version_number} until indexing is Ready."
                    if ready_version
                    else "Publish to create the first indexed snapshot."
                )
            ),
            "failureReason": version.failure_reason if version else None,
        },
        "versions": [
            {
                "id": item.id,
                "versionNumber": item.version_number,
                "status": item.indexing_status,
                "queuedAt": item.queued_at.isoformat(),
                "indexedAt": item.indexed_at.isoformat() if item.indexed_at else None,
            }
            for item in sorted(
                job.versions,
                key=lambda version_item: version_item.version_number,
                reverse=True,
            )
        ],
    }


def application_payload(application: Application) -> dict:
    return {
        "id": application.id,
        "jobId": application.job_id,
        "jobVersionId": application.job_version_id,
        "candidateId": application.candidate_id,
        "coverNote": application.cover_note,
        "status": application.status,
        "sourceLabel": application.source_label,
        "createdAt": application.created_at.isoformat(),
        "withdrawnAt": application.withdrawn_at.isoformat()
        if application.withdrawn_at
        else None,
    }


def dispute_payload(dispute: Dispute) -> dict:
    return {
        "id": dispute.id,
        "jobId": dispute.job_id,
        "retrievalRecordId": dispute.retrieval_record_id,
        "category": dispute.category,
        "summary": dispute.summary,
        "context": dispute.context,
        "status": dispute.status,
        "assignedTeam": dispute.assigned_team,
        "correlationId": dispute.correlation_id,
        "createdAt": dispute.created_at.isoformat(),
        "updatedAt": dispute.updated_at.isoformat(),
    }


def invoice_payload(invoice: Invoice) -> dict:
    return {
        "id": invoice.id,
        "planName": invoice.plan_name,
        "amountCents": invoice.amount_cents,
        "status": invoice.status,
        "notes": invoice.notes,
        "createdAt": invoice.created_at.isoformat(),
    }


def notification_payload(notification: Notification) -> dict:
    return {
        "id": notification.id,
        "title": notification.title,
        "body": notification.body,
        "kind": notification.kind,
        "read": notification.read,
        "createdAt": notification.created_at.isoformat(),
    }


def saved_search_payload(saved_search: SavedSearch) -> dict:
    return {
        "id": saved_search.id,
        "label": saved_search.label,
        "query": saved_search.query,
        "createdAt": saved_search.created_at.isoformat(),
    }


def api_key_payload(api_key: ApiKey) -> dict:
    return {
        "id": api_key.id,
        "label": api_key.label,
        "keyPrefix": api_key.key_prefix,
        "scopes": api_key.scopes,
        "createdAt": api_key.created_at.isoformat(),
    }


def employer_applications_payload(db: Session, job: Job) -> list[dict]:
    config = get_or_create_config(db)
    applications = db.scalars(
        select(Application)
        .where(Application.job_id == job.id)
        .order_by(Application.created_at.desc())
    ).all()
    users = (
        {
            user.id: user
            for user in db.scalars(
                select(User).where(
                    User.id.in_([item.candidate_id for item in applications])
                )
            ).all()
        }
        if applications
        else {}
    )
    rows: list[dict] = []
    for application in applications:
        cand = users[application.candidate_id]
        profile = cand.profile
        fit_score, fit_factors = applicant_fit_for_job(
            job, profile, application.job_version_id, config
        )
        rows.append(
            {
                **application_payload(application),
                "fitScore": fit_score,
                "fitFactors": fit_factors,
                "candidate": {
                    "id": cand.id,
                    "fullName": cand.full_name,
                    "headline": profile.headline if profile else "",
                    "skills": profile.skills if profile else [],
                },
            }
        )
    rows.sort(key=lambda item: item["fitScore"], reverse=True)
    settings = get_settings()
    merge_applicant_ai_fit_batch(
        db,
        job,
        rows,
        api_key=settings.openai_api_key,
        model=settings.openai_model,
    )
    return rows
