from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import require_employer, verify_csrf
from app.domain.serializers import api_key_payload
from app.models import ApiKey, User
from app.schemas import ApiKeyRequest
from app.security import new_api_key


router = APIRouter(prefix="/integrations", tags=["integrations"])


@router.get("/api-keys")
def list_api_keys(
    user: User = Depends(require_employer),
    db: Session = Depends(get_db),
) -> dict:
    keys = db.scalars(
        select(ApiKey)
        .where(ApiKey.organization_id == user.organization_id)
        .order_by(ApiKey.created_at.desc())
    ).all()
    return {"data": [api_key_payload(key) for key in keys]}


@router.post("/api-keys")
def create_api_key(
    payload: ApiKeyRequest,
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    key_prefix, key_hash = new_api_key()
    api_key = ApiKey(
        organization_id=user.organization_id,
        label=payload.label,
        key_prefix=key_prefix,
        key_hash=key_hash,
        scopes=payload.scopes,
    )
    db.add(api_key)
    db.commit()
    db.refresh(api_key)
    return {"data": {**api_key_payload(api_key), "secretPreview": f"{key_prefix}..."}}


@router.get("/events/sample")
def sample_events(
    _user: User = Depends(require_employer),
) -> dict:
    return {
        "data": {
            "jobPublished": {
                "type": "job.published",
                "version": "v1",
                "payload": {
                    "jobId": "job_123",
                    "jobVersion": 3,
                    "status": "published",
                    "placement": "organic",
                },
            },
            "applicationSubmitted": {
                "type": "application.submitted",
                "version": "v1",
                "payload": {
                    "applicationId": "app_123",
                    "jobId": "job_123",
                    "jobVersion": 3,
                    "candidateId": "cand_456",
                },
            },
        }
    }
