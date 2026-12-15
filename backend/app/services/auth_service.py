from datetime import datetime, timezone
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.core.security import decode_access_token, jti_digest
from app.database.connection import get_db
from app.models.user import RevokedToken, User

bearer = HTTPBearer(auto_error=False)

def authenticated_user_and_claims(credentials: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)) -> tuple[User,dict]:
    if credentials is None:
        raise HTTPException(401, "Authentication required", headers={"WWW-Authenticate": "Bearer"})
    claims = decode_access_token(credentials.credentials)
    if db.get(RevokedToken, jti_digest(claims["jti"])) is not None:
        raise HTTPException(401, "Token revoked")
    user = db.get(User, int(claims["sub"]))
    if user is None or not user.is_active:
        raise HTTPException(401, "Invalid credentials")
    return user, claims

def current_user(value: tuple[User,dict] = Depends(authenticated_user_and_claims)) -> User:
    return value[0]

def admin_user(user: User = Depends(current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(403, "Administrator access required")
    return user
