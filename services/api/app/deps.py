from datetime import datetime, timezone
from uuid import uuid4

from fastapi import Cookie, Depends, Header, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.models import SessionModel, User


settings = get_settings()


def get_correlation_id(
    request: Request, x_correlation_id: str | None = Header(default=None)
) -> str:
    correlation_id = (
        x_correlation_id or request.headers.get("x-correlation-id") or str(uuid4())
    )
    request.state.correlation_id = correlation_id
    return correlation_id


def get_current_user(
    db: Session = Depends(get_db),
    session_token: str | None = Cookie(
        default=None, alias=settings.session_cookie_name
    ),
) -> User | None:
    if not session_token:
        return None

    session = db.scalar(
        select(SessionModel).where(SessionModel.session_token == session_token)
    )
    if not session:
        return None
    expires_at = session.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        db.delete(session)
        db.commit()
        return None
    return session.user


def require_user(user: User | None = Depends(get_current_user)) -> User:
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required"
        )
    return user


def require_employer(user: User = Depends(require_user)) -> User:
    if user.role not in {"employer", "operator"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Employer access required"
        )
    return user


def require_operator(user: User = Depends(require_user)) -> User:
    if user.role != "operator":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Operator access required"
        )
    return user


def verify_csrf(
    db: Session = Depends(get_db),
    user: User = Depends(require_user),
    session_token: str | None = Cookie(
        default=None, alias=settings.session_cookie_name
    ),
    x_csrf_token: str | None = Header(default=None),
) -> User:
    session = db.scalar(
        select(SessionModel).where(
            SessionModel.session_token == session_token, SessionModel.user_id == user.id
        )
    )
    if not session or session.csrf_token != x_csrf_token:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Invalid CSRF token"
        )
    return user
