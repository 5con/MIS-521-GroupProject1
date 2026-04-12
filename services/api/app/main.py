from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.adapters import get_vector_store
from app.adapters.postgres import database_backend
from app.api.v1.router import api_router
from app.config import get_settings
from app.db import Base, SessionLocal, engine
from app.db_schema import apply_sqlite_migrations
from app.domain.services import rebuild_vector_store_from_ready_versions
from app.seed import seed_demo_data


settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    apply_sqlite_migrations(engine)
    vector_store = get_vector_store()
    vector_store.reset()
    with SessionLocal() as db:
        seed_demo_data(db, settings.default_demo_password)
        rebuild_vector_store_from_ready_versions(db)
    yield


app = FastAPI(title=settings.app_name, version="0.2.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.web_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.get("/")
def root() -> dict:
    return {
        "data": {
            "name": settings.app_name,
            "product": settings.product_name,
            "docs": "/docs",
            "openApi": "/openapi.json",
            "status": "ok",
            "databaseBackend": database_backend(settings.database_url),
            "vectorBackend": settings.vector_backend,
        }
    }
