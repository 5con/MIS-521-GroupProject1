from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.adapters.postgres import database_backend
from app.config import get_settings
from app.db import get_db
from app.models import Dispute, Job, RetrievalRecord


router = APIRouter(prefix="/public", tags=["public"])
settings = get_settings()


@router.get("/health")
def health() -> dict:
    return {"data": {"status": "ok", "product": settings.product_name, "databaseBackend": database_backend(settings.database_url), "vectorBackend": settings.vector_backend}}


@router.get("/how-it-works")
def how_it_works() -> dict:
    return {
        "data": {
            "positioning": "Clearlane assists matching and authoring; humans decide whether to apply, shortlist, or hire.",
            "matching": [
                "Hybrid retrieval combines lexical and semantic signals when personalization is enabled.",
                "AI-off switches discovery to a directory-style path without personalized vectors.",
                "Paid placement stays labeled and separate from organic match quality.",
            ],
            "trust": [
                "Every surfaced match can include a short grounded Why.",
                "Material job edits create a new indexed version with visible queued, ready, or failed status.",
                "Mismatch reports route to human review with correlation-friendly lineage.",
            ],
            "limits": [
                "This demo uses mock billing, seeded data, and adapter-backed demo semantic matching.",
                "Live money movement is intentionally out of scope.",
            ],
        }
    }


@router.get("/plans")
def plans() -> dict:
    return {
        "data": [
            {
                "name": "free",
                "label": "Free",
                "priceMonthly": 0,
                "features": [
                    "Basic Why",
                    "Directory browse",
                    "Apply and withdraw",
                    "AI-off toggle",
                ],
            },
            {
                "name": "pro",
                "label": "Pro",
                "priceMonthly": 49,
                "features": [
                    "Hybrid matching",
                    "Resume assist",
                    "Job drafting assist",
                    "Priority dispute context",
                ],
            },
            {
                "name": "team",
                "label": "Team",
                "priceMonthly": 129,
                "features": [
                    "Team seats",
                    "Ops export",
                    "Priority queue visibility",
                    "Pipeline collaboration",
                ],
            },
        ]
    }


@router.get("/trust-report")
def trust_report(db: Session = Depends(get_db)) -> dict:
    return {
        "data": {
            "publishedJobs": db.scalar(select(func.count()).select_from(Job)) or 0,
            "retrievalRecords": db.scalar(
                select(func.count()).select_from(RetrievalRecord)
            )
            or 0,
            "openDisputes": db.scalar(
                select(func.count())
                .select_from(Dispute)
                .where(Dispute.status == "open")
            )
            or 0,
            "notes": [
                "Trust metrics in this demo are illustrative and grounded in local seeded data.",
                "Sponsored placement is disclosed separately from organic matching.",
            ],
        }
    }
