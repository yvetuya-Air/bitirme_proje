"""Behaviorguard API: authentication, projects, telemetry and reporting."""
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import get_settings
from app.core.security import jwt_secret
from app.core.errors import register_error_handlers
from app.core.logging_config import setup_logging
from app.database.base import Base
from app.database.connection import engine
from app.models import User, RevokedToken
from app.routers.health import router as health_router
from app.routers.auth import router as auth_router
from app.routers.projects import router as projects_router
from app.routers.telemetry import router as telemetry_router
from app.routers.liveness import router as liveness_router
from app.routers.reporting import router as reporting_router
from app.routers.research import router as research_router
from app.routers.demo import router as demo_router
from app.routers.ml_experiment import router as ml_experiment_router

settings = get_settings()
setup_logging(settings.log_level)
@asynccontextmanager
async def lifespan(app: FastAPI):
    jwt_secret()
    Base.metadata.create_all(bind=engine)
    yield

app = FastAPI(title=settings.app_name, lifespan=lifespan)
register_error_handlers(app)
app.add_middleware(CORSMiddleware, allow_origins=settings.allowed_origins, allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], allow_headers=["Authorization", "Content-Type", "Accept"])
app.include_router(health_router)
app.include_router(auth_router)
app.include_router(projects_router)
app.include_router(telemetry_router)
app.include_router(liveness_router)
app.include_router(reporting_router)
app.include_router(research_router)
app.include_router(demo_router)
app.include_router(ml_experiment_router)


@app.get("/", tags=["System"])
def root():
    return {"service":"Behaviorguard","status":"online"}
