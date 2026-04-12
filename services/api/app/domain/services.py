from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

import numpy as np
from sklearn.cluster import KMeans

from app.adapters import get_vector_store
from app.adapters.vector import VectorDocument
from app.config import get_settings
from app.models import (
    AppConfig,
    AuditEvent,
    Invoice,
    Job,
    JobVersion,
    Notification,
    Subscription,
    utcnow,
)


settings = get_settings()
MATERIAL_FIELDS = [
    "title",
    "summary",
    "location",
    "remote",
    "employment_type",
    "compensation_min",
    "compensation_max",
    "skills",
    "responsibilities",
    "requirements",
]


def get_or_create_config(db: Session) -> AppConfig:
    config = db.get(AppConfig, 1)
    if not config:
        config = AppConfig(id=1)
        db.add(config)
        db.commit()
        db.refresh(config)
    return config


def job_snapshot(job: Job) -> dict[str, Any]:
    return {
        "title": job.title,
        "summary": job.summary,
        "location": job.location,
        "remote": job.remote,
        "employment_type": job.employment_type,
        "compensationMin": job.compensation_min,
        "compensationMax": job.compensation_max,
        "skills": job.skills,
        "responsibilities": job.responsibilities,
        "requirements": job.requirements,
        "placementType": job.placement_type,
    }


def queue_job_version(db: Session, job: Job) -> JobVersion:
    job.current_version_number += 1
    version = JobVersion(
        job_id=job.id,
        version_number=job.current_version_number,
        snapshot=job_snapshot(job),
        material_fields=MATERIAL_FIELDS,
        indexing_status="queued",
        queued_at=utcnow(),
    )
    db.add(version)
    db.flush()
    return version


def sync_job_version_to_vector_store(job: Job, version: JobVersion) -> None:
    get_vector_store().upsert_job_version(
        VectorDocument(
            job_id=job.id,
            job_version_id=version.id,
            title=job.title,
            summary=job.summary,
            skills=job.skills,
            requirements=job.requirements,
            responsibilities=job.responsibilities,
            location=job.location,
        )
    )


def current_job_version(db: Session, job: Job) -> JobVersion | None:
    return db.scalar(
        select(JobVersion)
        .where(JobVersion.job_id == job.id)
        .order_by(JobVersion.version_number.desc())
    )


def rebuild_vector_store_from_ready_versions(db: Session) -> None:
    vector_store = get_vector_store()
    for version in db.scalars(select(JobVersion).where(JobVersion.indexing_status == "ready")).all():
        sync_job_version_to_vector_store(version.job, version)
    refresh_job_embedding_clusters(db)


def refresh_job_embedding_clusters(db: Session) -> None:
    """Assign KMeans cluster ids to ready job versions from stored embedding vectors."""
    store = get_vector_store()
    pairs = list(store.iter_indexed_embeddings())
    if not pairs:
        return
    ids = [p[0] for p in pairs]
    matrix = np.array([p[1] for p in pairs], dtype=np.float64)
    n = len(ids)
    k = max(1, min(8, n))
    k = min(k, n)
    if n == 1:
        labels = [0]
    else:
        model = KMeans(n_clusters=k, random_state=42, n_init=10)
        labels = model.fit_predict(matrix)
    for vid, label in zip(ids, labels, strict=True):
        version = db.get(JobVersion, vid)
        if version:
            version.embedding_cluster = int(label)
    db.commit()


def advance_indexing(db: Session) -> None:
    threshold = utcnow() - timedelta(seconds=settings.indexing_delay_seconds)
    queued_versions = db.scalars(
        select(JobVersion).where(
            JobVersion.indexing_status == "queued", JobVersion.queued_at <= threshold
        )
    ).all()
    changed = False
    for version in queued_versions:
        version.indexing_status = "ready"
        version.indexed_at = utcnow()
        sync_job_version_to_vector_store(version.job, version)
        changed = True
    if changed:
        db.commit()
        refresh_job_embedding_clusters(db)


def ensure_subscription(
    db: Session, account_type: str, account_id: str, plan_name: str = "free"
) -> Subscription:
    subscription = db.scalar(
        select(Subscription).where(
            Subscription.account_type == account_type,
            Subscription.account_id == account_id,
        )
    )
    if not subscription:
        flags = plan_features(plan_name)
        subscription = Subscription(
            account_type=account_type,
            account_id=account_id,
            plan_name=plan_name,
            feature_flags=flags,
        )
        db.add(subscription)
        db.commit()
        db.refresh(subscription)
    return subscription


def plan_features(plan_name: str) -> list[str]:
    feature_map = {
        "free": ["organic-discovery", "apply", "basic-why"],
        "pro": [
            "organic-discovery",
            "hybrid-matching",
            "resume-assist",
            "job-assist",
            "ops-export",
        ],
        "team": [
            "organic-discovery",
            "hybrid-matching",
            "resume-assist",
            "job-assist",
            "ops-export",
            "team-roles",
            "priority-queue",
        ],
    }
    return feature_map.get(plan_name, feature_map["free"])


def create_mock_invoice(
    db: Session, account_type: str, account_id: str, plan_name: str
) -> Invoice:
    price_map = {"free": 0, "pro": 4900, "team": 12900}
    invoice = Invoice(
        account_type=account_type,
        account_id=account_id,
        plan_name=plan_name,
        amount_cents=price_map.get(plan_name, 0),
        status="pending_mock_payment",
    )
    db.add(invoice)
    db.commit()
    db.refresh(invoice)
    return invoice


def settle_mock_invoice(db: Session, invoice: Invoice) -> Subscription:
    invoice.status = "paid_mock"
    subscription = ensure_subscription(
        db, invoice.account_type, invoice.account_id, invoice.plan_name
    )
    subscription.plan_name = invoice.plan_name
    subscription.feature_flags = plan_features(invoice.plan_name)
    db.commit()
    db.refresh(subscription)
    return subscription


def audit(
    db: Session,
    actor_id: str | None,
    event_type: str,
    entity_type: str,
    entity_id: str,
    correlation_id: str,
    metadata: dict[str, Any] | None = None,
) -> None:
    event = AuditEvent(
        actor_id=actor_id,
        event_type=event_type,
        entity_type=entity_type,
        entity_id=entity_id,
        correlation_id=correlation_id,
        event_metadata=metadata or {},
    )
    db.add(event)
    db.commit()


def notify(
    db: Session, user_id: str, title: str, body: str, kind: str = "info"
) -> None:
    db.add(Notification(user_id=user_id, title=title, body=body, kind=kind))
    db.commit()
