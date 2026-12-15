from fastapi import APIRouter, Depends

from app.models.user import User
from app.services.auth_service import current_user
from app.services.demo import demo_timeline

router = APIRouter(prefix="/demo", tags=["Synthetic demonstration"])


@router.get("/timeline")
def timeline(_user: User = Depends(current_user)):
    return demo_timeline()
