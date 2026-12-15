from fastapi import APIRouter, Depends
from app.models.user import User
from app.services.auth_service import current_user
from app.services.ml_experiment import synthetic_comparison

router = APIRouter(prefix="/ml-experiment", tags=["Synthetic ML benchmark"])


@router.get("/synthetic-comparison")
def compare(_user: User = Depends(current_user)):
    return synthetic_comparison()
