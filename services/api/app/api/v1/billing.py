from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import require_user, verify_csrf
from app.domain.serializers import invoice_payload, subscription_payload
from app.domain.services import (
    create_mock_invoice,
    ensure_subscription,
    settle_mock_invoice,
)
from app.models import Invoice, User
from app.schemas import BillingUpgradeRequest


router = APIRouter(prefix="/billing", tags=["billing"])


def billing_account(user: User) -> tuple[str, str]:
    if user.organization_id and user.role in {"employer", "operator"}:
        return "organization", user.organization_id
    return "user", user.id


@router.get("/overview")
def overview(
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
) -> dict:
    account_type, account_id = billing_account(user)
    subscription = ensure_subscription(db, account_type, account_id, user.tier)
    invoices = db.scalars(
        select(Invoice)
        .where(Invoice.account_type == account_type, Invoice.account_id == account_id)
        .order_by(Invoice.created_at.desc())
    ).all()
    return {
        "data": {
            "subscription": subscription_payload(subscription),
            "invoices": [invoice_payload(invoice) for invoice in invoices],
            "mode": "mock-only",
        }
    }


@router.post("/upgrade")
def upgrade(
    payload: BillingUpgradeRequest,
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    account_type, account_id = billing_account(user)
    invoice = create_mock_invoice(db, account_type, account_id, payload.plan_name)
    return {"data": invoice_payload(invoice)}


@router.post("/invoices/{invoice_id}/confirm-mock-payment")
def confirm_mock_payment(
    invoice_id: str,
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    account_type, account_id = billing_account(user)
    invoice = db.get(Invoice, invoice_id)
    if (
        not invoice
        or invoice.account_type != account_type
        or invoice.account_id != account_id
    ):
        raise HTTPException(status_code=404, detail="Invoice not found")
    subscription = settle_mock_invoice(db, invoice)
    return {
        "data": {
            "invoice": invoice_payload(invoice),
            "subscription": subscription_payload(subscription),
        }
    }
