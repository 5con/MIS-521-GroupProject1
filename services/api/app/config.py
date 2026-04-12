from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Directory containing pyproject.toml / .env.example (services/api/). Loading from here avoids
# missing OPENAI_* when uvicorn is started from the monorepo root (cwd-relative ".env" would miss it).
_API_ROOT = Path(__file__).resolve().parent.parent


def _dotenv_paths() -> tuple[Path, ...]:
    """Load API .env from package dir (not process cwd). Optional monorepo root .env first."""
    paths: list[Path] = []
    if _API_ROOT.name == "api" and _API_ROOT.parent.name == "services":
        paths.append(_API_ROOT.parent.parent / ".env")
    paths.append(_API_ROOT / ".env")
    return tuple(paths)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=_dotenv_paths(),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    product_name: str = "Clearlane"
    product_slug: str = "clearlane"
    app_name: str = "Clearlane API"
    environment: Literal["development", "production", "test"] = "development"
    database_url: str = "sqlite:///./services/api/clearlane.db"
    web_origin: str = "http://localhost:5173"
    session_cookie_name: str = "clearlane_session"
    session_ttl_hours: int = 24 * 7
    indexing_delay_seconds: int = 2
    inline_worker: bool = True
    vector_backend: Literal["demo", "milvus"] = "demo"
    milvus_endpoint: str | None = None
    milvus_collection: str = "clearlane_jobs"
    default_demo_password: str = Field(default="demo1234", min_length=8)
    openai_api_key: str | None = None
    openai_model: str = "gpt-4o-mini"
    openai_embedding_model: str = "text-embedding-3-small"

    @field_validator("openai_api_key", mode="before")
    @classmethod
    def normalize_openai_api_key(cls, v: object) -> str | None:
        if v is None:
            return None
        s = str(v).strip()
        return s or None


@lru_cache
def get_settings() -> Settings:
    return Settings()
