"""Lightweight SQLite column adds for dev DBs created before new fields."""

from __future__ import annotations

from sqlalchemy import text
from sqlalchemy.engine import Engine


def apply_sqlite_migrations(engine: Engine) -> None:
    if engine.dialect.name != "sqlite":
        return
    with engine.begin() as conn:
        for table, col, sql_type in (
            ("job_versions", "embedding_cluster", "INTEGER"),
            ("app_config", "llm_fit_weight", "REAL DEFAULT 0.2"),
            ("applications", "ai_fit_cache", "TEXT DEFAULT '{}'"),
        ):
            rows = conn.execute(text(f"PRAGMA table_info({table})")).fetchall()
            names = {r[1] for r in rows}
            if col not in names:
                conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {col} {sql_type}"))
