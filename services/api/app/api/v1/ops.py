from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_correlation_id, require_operator, verify_csrf
from app.domain.serializers import dispute_payload
from app.domain.services import audit, get_or_create_config
from app.models import AuditEvent, Dispute, RetrievalRecord, User
from app.schemas import ConfigUpdateRequest, DisputeStatusRequest


router = APIRouter(prefix="/ops", tags=["ops"])


@router.get("/dashboard")
def dashboard(
    _user: User = Depends(require_operator),
    db: Session = Depends(get_db),
) -> dict:
    disputes = db.scalars(select(Dispute).order_by(Dispute.created_at.desc())).all()
    open_count = len([item for item in disputes if item.status == "open"])
    return {
        "data": {
            "queueDepth": open_count,
            "recentDisputes": [dispute_payload(item) for item in disputes[:5]],
            "statusCards": [
                {"label": "Open disputes", "value": open_count},
                {
                    "label": "Escalated",
                    "value": len(
                        [item for item in disputes if item.status == "escalated"]
                    ),
                },
                {
                    "label": "Resolved",
                    "value": len(
                        [item for item in disputes if item.status == "resolved"]
                    ),
                },
            ],
        }
    }


@router.get("/disputes")
def list_disputes(
    _user: User = Depends(require_operator),
    db: Session = Depends(get_db),
) -> dict:
    disputes = db.scalars(select(Dispute).order_by(Dispute.created_at.desc())).all()
    return {"data": [dispute_payload(item) for item in disputes]}


@router.patch("/disputes/{dispute_id}")
def update_dispute(
    dispute_id: str,
    payload: DisputeStatusRequest,
    correlation_id: str = Depends(get_correlation_id),
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    if user.role != "operator":
        raise HTTPException(status_code=403, detail="Operator access required")
    dispute = db.get(Dispute, dispute_id)
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found")
    dispute.status = payload.status
    db.add(dispute)
    db.commit()
    db.refresh(dispute)
    audit(
        db,
        user.id,
        "dispute.status_updated",
        "dispute",
        dispute.id,
        correlation_id,
        {"status": payload.status},
    )
    return {"data": dispute_payload(dispute)}


@router.get("/config")
def get_config(
    _user: User = Depends(require_operator),
    db: Session = Depends(get_db),
) -> dict:
    config = get_or_create_config(db)
    return {
        "data": {
            "lexicalWeight": config.lexical_weight,
            "semanticWeight": config.semantic_weight,
            "structuredWeight": config.structured_weight,
            "denseEnabled": config.dense_enabled,
            "llmFitWeight": config.llm_fit_weight,
            "explanationMode": config.explanation_mode,
        }
    }


@router.patch("/config")
def update_config(
    payload: ConfigUpdateRequest,
    correlation_id: str = Depends(get_correlation_id),
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    if user.role != "operator":
        raise HTTPException(status_code=403, detail="Operator access required")
    config = get_or_create_config(db)
    config.lexical_weight = payload.lexical_weight
    config.semantic_weight = payload.semantic_weight
    config.structured_weight = payload.structured_weight
    config.dense_enabled = payload.dense_enabled
    config.llm_fit_weight = payload.llm_fit_weight
    config.explanation_mode = payload.explanation_mode
    db.add(config)
    db.commit()
    audit(
        db,
        user.id,
        "config.updated",
        "app_config",
        "1",
        correlation_id,
        {"denseEnabled": payload.dense_enabled},
    )
    return {
        "data": {
            "lexicalWeight": config.lexical_weight,
            "semanticWeight": config.semantic_weight,
            "structuredWeight": config.structured_weight,
            "denseEnabled": config.dense_enabled,
            "llmFitWeight": config.llm_fit_weight,
            "explanationMode": config.explanation_mode,
        }
    }


@router.get("/lineage/{correlation_id}")
def lineage(
    correlation_id: str,
    _user: User = Depends(require_operator),
    db: Session = Depends(get_db),
) -> dict:
    records = db.scalars(
        select(RetrievalRecord)
        .where(RetrievalRecord.correlation_id == correlation_id)
        .order_by(RetrievalRecord.created_at.desc())
    ).all()
    return {
        "data": [
            {
                "recordId": record.id,
                "jobId": record.job_id,
                "jobVersionId": record.job_version_id,
                "personalizationMode": record.personalization_mode,
                "degradedTier": record.degraded_tier,
                "scores": {
                    "lexical": record.lexical_score,
                    "semantic": record.semantic_score,
                    "organic": record.organic_score,
                },
                "whyFactors": record.why_factors,
                "lineage": record.lineage,
                "createdAt": record.created_at.isoformat(),
            }
            for record in records
        ]
    }


@router.get("/audit-events")
def audit_events(
    _user: User = Depends(require_operator),
    db: Session = Depends(get_db),
) -> dict:
    events = db.scalars(
        select(AuditEvent).order_by(AuditEvent.created_at.desc()).limit(50)
    ).all()
    return {
        "data": [
            {
                "id": event.id,
                "eventType": event.event_type,
                "entityType": event.entity_type,
                "entityId": event.entity_id,
                "correlationId": event.correlation_id,
                "metadata": event.event_metadata,
                "createdAt": event.created_at.isoformat(),
            }
            for event in events
        ]
    }
