import hashlib
import secrets
from datetime import datetime, timedelta, timezone
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError, InvalidHashError
from fastapi import HTTPException, status
from app.core.config import get_settings

hasher = PasswordHasher(time_cost=3, memory_cost=65536, parallelism=4)
DUMMY_HASH = hasher.hash("not-a-real-user-password")

def hash_password(password: str) -> str:
    return hasher.hash(password)

def verify_password(password: str, stored: str) -> bool:
    try:
        return hasher.verify(stored, password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False

def jwt_secret() -> str:
    secret = get_settings().jwt_secret
    if not secret or len(secret.encode()) < 32:
        raise RuntimeError("JWT_SECRET must contain at least 32 UTF-8 bytes. Run start-behaviorguard.ps1 or correct backend/.env and your environment.")
    return secret

def make_access_token(user_id: int) -> tuple[str,int]:
    settings = get_settings()
    lifetime = settings.access_token_minutes * 60
    now = datetime.now(timezone.utc)
    token = jwt.encode({"sub": str(user_id), "jti": secrets.token_urlsafe(32),
        "iat": now, "nbf": now, "exp": now + timedelta(seconds=lifetime), "typ": "access"},
        jwt_secret(), algorithm="HS256")
    return token, lifetime

def decode_access_token(token: str) -> dict:
    try:
        data = jwt.decode(token, jwt_secret(), algorithms=["HS256"], options={"require": ["sub", "jti", "iat", "exp", "nbf"]})
        if data.get("typ") != "access" or not str(data.get("sub", "")).isdigit():
            raise jwt.InvalidTokenError()
        return data
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expired", headers={"WWW-Authenticate": "Bearer"})
    except jwt.PyJWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials token", headers={"WWW-Authenticate": "Bearer"})

def jti_digest(jti: str) -> str:
    return hashlib.sha256(jti.encode()).hexdigest()
