from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.deps import get_current_user
from app.domain.serializers import user_payload
from app.domain.services import ensure_subscription
from app.models import CandidateProfile, Organization, SessionModel, User
from app.schemas import LoginRequest, RegisterRequest
from app.security import hash_password, new_session_tokens, session_ttl, verify_password


router = APIRouter(prefix="/auth", tags=["auth"])
settings = get_settings()


def issue_session(db: Session, response: Response, user: User) -> str:
    session_token, csrf_token = new_session_tokens()
    session = SessionModel(
        user_id=user.id,
        session_token=session_token,
        csrf_token=csrf_token,
        expires_at=datetime.now(timezone.utc) + session_ttl(),
    )
    db.add(session)
    db.commit()
    response.set_cookie(
        settings.session_cookie_name,
        session_token,
        httponly=True,
        samesite="lax",
        secure=False,
        max_age=int(session_ttl().total_seconds()),
    )
    return csrf_token


@router.post("/register")
def register(
    payload: RegisterRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> dict:
    if db.scalar(select(User).where(User.email == payload.email)):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Email already registered"
        )

    organization = None
    if payload.role == "employer":
        if not payload.organization_name:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Organization name is required for employer accounts",
            )
        organization = Organization(
            name=payload.organization_name,
            summary="New Clearlane organization",
            industry="General",
            location="Remote",
        )
        db.add(organization)
        db.flush()

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role=payload.role,
        organization_id=organization.id if organization else None,
        tier="pro" if payload.role == "employer" else "free",
    )
    db.add(user)
    db.flush()

    if user.role == "candidate":
        db.add(
            CandidateProfile(
                user_id=user.id, headline="", summary="", skills=[], preferred_roles=[]
            )
        )

    ensure_subscription(
        db,
        "organization" if organization else "user",
        organization.id if organization else user.id,
        user.tier,
    )
    db.commit()
    db.refresh(user)
    csrf_token = issue_session(db, response, user)
    return {"data": user_payload(db, user, csrf_token=csrf_token)}


@router.post("/login")
def login(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> dict:
    user = db.scalar(select(User).where(User.email == payload.email))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password"
        )

    csrf_token = issue_session(db, response, user)
    return {"data": user_payload(db, user, csrf_token=csrf_token)}


@router.post("/logout")
def logout(
    response: Response,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_current_user),
) -> dict:
    # Idempotent: no CSRF (SameSite=Lax + low impact). Handles double-submit and races
    # after the session row is already gone.
    if user:
        db.execute(delete(SessionModel).where(SessionModel.user_id == user.id))
        db.commit()
    response.delete_cookie(settings.session_cookie_name)
    return {"data": {"ok": True}}


@router.get("/me")
def me(
    user: User | None = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    if not user:
        return {"data": None}

    session = db.scalar(
        select(SessionModel)
        .where(SessionModel.user_id == user.id)
        .order_by(SessionModel.created_at.desc())
    )
    csrf_token = session.csrf_token if session else None
    return {"data": user_payload(db, user, csrf_token=csrf_token)}


@router.get("/demo-users")
def demo_users() -> dict:
    return {
        "data": [
            {
                "email": "jordan@clearlane.dev",
                "password": settings.default_demo_password,
                "role": "candidate",
            },
            {
                "email": "alex@clearlane.dev",
                "password": settings.default_demo_password,
                "role": "candidate",
            },
            {
                "email": "sam@clearlane.dev",
                "password": settings.default_demo_password,
                "role": "candidate",
            },
            {
                "email": "morgan@clearlane.dev",
                "password": settings.default_demo_password,
                "role": "employer",
            },
            {
                "email": "riley@clearlane.dev",
                "password": settings.default_demo_password,
                "role": "operator",
            },
        ]
    }
