from __future__ import annotations

from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import sessionmaker

from app.config import Settings


def normalize_database_url(settings: Settings) -> str:
    url = settings.database_url
    if url.startswith("sqlite:///"):
        relative = url.removeprefix("sqlite:///")
        Path(relative).parent.mkdir(parents=True, exist_ok=True)
    return url


def database_backend(url: str) -> str:
    if url.startswith("postgresql"):
        return "postgresql"
    if url.startswith("sqlite"):
        return "sqlite"
    return "generic-sqlalchemy"


def create_database_engine(settings: Settings) -> Engine:
    url = normalize_database_url(settings)
    connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
    return create_engine(
        url, connect_args=connect_args, pool_pre_ping=not url.startswith("sqlite")
    )


def create_session_factory(engine: Engine):
    return sessionmaker(
        bind=engine, autoflush=False, autocommit=False, expire_on_commit=False
    )
