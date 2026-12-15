import logging
from fastapi import APIRouter, status
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from app.database.connection import database_is_available

router = APIRouter(tags=["System"])
logger = logging.getLogger(__name__)


@router.get("/health")
def health():
    try:
        database_is_available()
        return {"status": "ok", "database": "connected"}
    except (SQLAlchemyError, OSError):
        logger.exception("Database health check failed")
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"status": "degraded", "database": "unavailable"},
        )
