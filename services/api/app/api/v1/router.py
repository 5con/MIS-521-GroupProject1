from fastapi import APIRouter

from app.api.v1 import (
    applications,
    auth,
    billing,
    disputes,
    integrations,
    jobs,
    match,
    ops,
    profiles,
    public,
)


api_router = APIRouter(prefix="/v1")
api_router.include_router(auth.router)
api_router.include_router(public.router)
api_router.include_router(profiles.router)
api_router.include_router(jobs.router)
api_router.include_router(match.router)
api_router.include_router(applications.router)
api_router.include_router(disputes.router)
api_router.include_router(ops.router)
api_router.include_router(billing.router)
api_router.include_router(integrations.router)
