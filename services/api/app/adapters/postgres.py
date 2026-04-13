from __future__ import annotations

from pathlib import Path

from sqlalchemy import create_engine, event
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
    if url.startswith("sqlite"):
        # WAL + busy wait: default SQLite locks hard under concurrent uvicorn workers.
        engine = create_engine(
            url,
            connect_args={"check_same_thread": False, "timeout": 30.0},
            pool_pre_ping=False,
        )

        @event.listens_for(engine, "connect")
        def _sqlite_pragmas(dbapi_conn, connection_record):
            cursor = dbapi_conn.cursor()
            cursor.execute("PRAGMA journal_mode=WAL")
            cursor.execute("PRAGMA busy_timeout=30000")
            cursor.close()

        return engine

    return create_engine(url, pool_pre_ping=True)


def create_session_factory(engine: Engine):
    return sessionmaker(
        bind=engine, autoflush=False, autocommit=False, expire_on_commit=False
    )
