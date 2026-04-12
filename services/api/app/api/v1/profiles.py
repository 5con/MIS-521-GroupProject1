from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.deps import require_user, verify_csrf
from app.domain.serializers import (
    notification_payload,
    profile_payload,
    saved_search_payload,
)
from app.domain.services import audit
from app.models import CandidateProfile, SavedSearch, User
from app.schemas import (
    AiSettingsRequest,
    AssistProfileRequest,
    AssistPromptRequest,
    OrganizationUpdateRequest,
    ProfileUpdateRequest,
    SavedSearchRequest,
)
from app.services.llm_assist import (
    organization_profile_assist,
    profile_from_prompt_assist,
    refine_profile_assist,
)


router = APIRouter(tags=["profiles"])


@router.get("/me/profile")
def get_profile(user: User = Depends(require_user)) -> dict:
    return {"data": profile_payload(user.profile)}


@router.put("/me/profile")
def update_profile(
    payload: ProfileUpdateRequest,
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    profile = user.profile or CandidateProfile(user_id=user.id)
    profile.headline = payload.headline
    profile.summary = payload.summary
    profile.skills = payload.skills
    profile.rate_min = payload.rate_min
    profile.rate_max = payload.rate_max
    profile.location = payload.location
    profile.visibility = payload.visibility
    profile.resume_text = payload.resume_text
    profile.preferred_roles = payload.preferred_roles
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return {"data": profile_payload(profile)}


@router.put("/me/settings/ai-mode")
def update_ai_settings(
    payload: AiSettingsRequest,
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    user.ai_mode = payload.ai_mode
    user.consent_embeddings = payload.consent_embeddings
    db.add(user)
    db.commit()
    db.refresh(user)
    return {
        "data": {
            "aiMode": user.ai_mode,
            "consentEmbeddings": user.consent_embeddings,
        }
    }


@router.post("/assist/profile-refine")
def refine_profile(
    payload: AssistProfileRequest,
    user: User = Depends(verify_csrf),
) -> dict:
    settings = get_settings()
    data = refine_profile_assist(
        payload.profile_text,
        user.full_name,
        api_key=settings.openai_api_key,
        model=settings.openai_model,
    )
    return {"data": data}


@router.post("/assist/profile-draft")
def draft_profile_from_prompt(
    payload: AssistPromptRequest,
    user: User = Depends(verify_csrf),
) -> dict:
    if user.role != "candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Profile drafting assist is for candidate accounts",
        )
    settings = get_settings()
    data = profile_from_prompt_assist(
        payload.prompt,
        user.full_name,
        api_key=settings.openai_api_key,
        model=settings.openai_model,
    )
    return {"data": data}


@router.post("/assist/organization-profile")
def draft_organization_profile(
    payload: AssistPromptRequest,
    user: User = Depends(verify_csrf),
) -> dict:
    if user.role not in {"employer", "operator"} or not user.organization:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization assist requires an employer or operator with an organization",
        )
    settings = get_settings()
    data = organization_profile_assist(
        payload.prompt,
        user.organization.name,
        api_key=settings.openai_api_key,
        model=settings.openai_model,
    )
    return {"data": data}


@router.put("/me/organization")
def update_organization(
    payload: OrganizationUpdateRequest,
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    if user.role not in {"employer", "operator"} or not user.organization_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization updates require an employer or operator seat",
        )
    org = user.organization
    org.summary = payload.summary
    org.industry = payload.industry
    org.location = payload.location
    db.add(org)
    db.commit()
    db.refresh(org)
    return {
        "data": {
            "id": org.id,
            "name": org.name,
            "summary": org.summary,
            "industry": org.industry,
            "location": org.location,
        }
    }


@router.get("/me/notifications")
def notifications(user: User = Depends(require_user)) -> dict:
    return {
        "data": [
            notification_payload(item)
            for item in sorted(
                user.notifications,
                key=lambda notification: notification.created_at,
                reverse=True,
            )
        ]
    }


@router.get("/me/saved-searches")
def saved_searches(
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
) -> dict:
    items = db.scalars(
        select(SavedSearch)
        .where(SavedSearch.user_id == user.id)
        .order_by(SavedSearch.created_at.desc())
    ).all()
    return {"data": [saved_search_payload(item) for item in items]}


@router.post("/me/saved-searches")
def create_saved_search(
    payload: SavedSearchRequest,
    user: User = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> dict:
    item = SavedSearch(user_id=user.id, label=payload.label, query=payload.query)
    db.add(item)
    db.commit()
    db.refresh(item)
    return {"data": saved_search_payload(item)}


@router.get("/me/export")
def export_account_summary(
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
) -> dict:
    audit(
        db,
        user.id,
        "export.account_summary",
        "user",
        user.id,
        "account-export",
        {"email": user.email},
    )
    return {
        "data": {
            "user": {
                "id": user.id,
                "email": user.email,
                "fullName": user.full_name,
                "role": user.role,
            },
            "profile": profile_payload(user.profile),
            "settings": {
                "aiMode": user.ai_mode,
                "consentEmbeddings": user.consent_embeddings,
            },
        }
    }
