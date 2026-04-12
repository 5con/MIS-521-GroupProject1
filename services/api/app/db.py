from collections.abc import Generator

from sqlalchemy.orm import DeclarativeBase, Session

from app.adapters.postgres import create_database_engine, create_session_factory
from app.config import get_settings


settings = get_settings()


class Base(DeclarativeBase):
    pass


engine = create_database_engine(settings)
SessionLocal = create_session_factory(engine)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
