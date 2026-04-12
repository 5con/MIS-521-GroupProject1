from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import require_user, verify_csrf
from app.domain.serializers import dispute_payload
from app.domain.services import notify
from app.models import Dispute, User
from app.schemas import DisputeCreateRequest


router = APIRouter(prefix="/disputes", tags=["disputes"])


@router.post("")
def create_dispute(
    payload: DisputeCreateRequest,
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    dispute = Dispute(
        user_id=user.id,
        job_id=payload.job_id,
        retrieval_record_id=payload.retrieval_record_id,
        category=payload.category,
        summary=payload.summary,
        context=payload.context,
        correlation_id=payload.context.get("correlationId") or f"dispute-{user.id[:6]}",
    )
    db.add(dispute)
    db.commit()
    db.refresh(dispute)
    operators = db.scalars(select(User).where(User.role == "operator")).all()
    for operator in operators:
        notify(
            db,
            operator.id,
            f"New dispute: {dispute.category}",
            dispute.summary,
            kind="warning",
        )
    return {"data": dispute_payload(dispute)}


@router.get("/me")
def my_disputes(
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
) -> dict:
    disputes = db.scalars(
        select(Dispute)
        .where(Dispute.user_id == user.id)
        .order_by(Dispute.created_at.desc())
    ).all()
    return {"data": [dispute_payload(dispute) for dispute in disputes]}
