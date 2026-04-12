from datetime import timedelta
from secrets import token_urlsafe

from argon2 import PasswordHasher

from app.config import get_settings


password_hasher = PasswordHasher()
settings = get_settings()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    try:
        return password_hasher.verify(hashed, password)
    except Exception:
        return False


def new_session_tokens() -> tuple[str, str]:
    return token_urlsafe(32), token_urlsafe(24)


def session_ttl() -> timedelta:
    return timedelta(hours=settings.session_ttl_hours)


def new_api_key() -> tuple[str, str]:
    raw = f"clearlane_{token_urlsafe(24)}"
    return raw[:14], hash_password(raw)
