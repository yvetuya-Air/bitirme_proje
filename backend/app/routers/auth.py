from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.database.connection import get_db
from app.models.user import User, RevokedToken
from app.schemas.auth import RegisterRequest, LoginRequest, UserOut, TokenOut, LogoutOut
from app.core.security import hash_password, verify_password, DUMMY_HASH, make_access_token, jti_digest
from app.services.auth_service import current_user, authenticated_user_and_claims, admin_user

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=UserOut, status_code=201)
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    username = body.username.lower()
    user = User(username=username, password_hash=hash_password(body.password), role="user")
    db.add(user)
    try:
        db.commit()
        db.refresh(user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Username already exists")
    return user

@router.post("/login", response_model=TokenOut)
def login(body: LoginRequest, db: Session = Depends(get_db)):
    username = body.username.lower()
    user = db.scalar(select(User).where(User.username == username))
    password_ok = verify_password(body.password, user.password_hash if user else DUMMY_HASH)
    if not user or not user.is_active or not password_ok:
        raise HTTPException(401, "Invalid credentials")
    token, lifetime = make_access_token(user.id)
    return TokenOut(access_token=token, expires_in=lifetime)

@router.post("/logout", response_model=LogoutOut)
def logout(value: tuple[User,dict] = Depends(authenticated_user_and_claims), db: Session = Depends(get_db)):
    _, claims = value
    db.add(RevokedToken(jti_hash=jti_digest(claims["jti"]), expires_at=datetime.fromtimestamp(claims["exp"], tz=timezone.utc)))
    db.commit()
    return LogoutOut()

@router.get("/me", response_model=UserOut)
def me(user: User = Depends(current_user)):
    return user

# Example permission dependency for future admin-only routes: Depends(admin_user).
