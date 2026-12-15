
from datetime import datetime, timedelta, timezone

import jwt
import pytest

from fastapi import APIRouter, Depends
from fastapi.testclient import TestClient


from app.main import app
from app.core.security import jwt_secret
from app.database.connection import engine
from app.services.auth_service import admin_user


# ========================================
# ROUTE DE TEST ADMINISTRATEUR
# ========================================

router = APIRouter()


@router.get("/tests/admin")
def admin_only(_=Depends(admin_user)):
    return {"ok": True}


# getattr évite AttributeError sur les
# éléments sans attribut .path
if not any(
    getattr(route, "path", None) == "/tests/admin"
    for route in app.routes
):
    app.include_router(router)


# ========================================
# FIXTURE CLIENT
# ========================================

@pytest.fixture(scope="module")
def client():
    try:
        with TestClient(app) as test_client:
            yield test_client

    finally:
        # Fermer les connexions SQLAlchemy
        engine.dispose()


# ========================================
# FONCTIONS UTILITAIRES
# ========================================

def signup(client, username):
    return client.post(
        "/auth/register",
        json={
            "username": username,
            "password": "a-good-password-123"
        }
    )


def login(
    client,
    username,
    password="a-good-password-123"
):
    return client.post(
        "/auth/login",
        json={
            "username": username,
            "password": password
        }
    )


# ========================================
# TEST 1 : INSCRIPTION
# ========================================

def test_register_and_duplicate(client):

    response = signup(client, "alice")

    assert response.status_code == 201

    duplicate = signup(client, "alice")

    assert duplicate.status_code == 409


# ========================================
# TEST 2 : MOTS DE PASSE
# ========================================

def test_short_password_and_wrong_password(client):

    short_password = client.post(
        "/auth/register",
        json={
            "username": "bob",
            "password": "short"
        }
    )

    assert short_password.status_code == 422

    wrong_password = login(
        client,
        "alice",
        "incorrect"
    )

    assert wrong_password.status_code == 401

    unknown_user = login(
        client,
        "unknown"
    )

    assert unknown_user.status_code == 401


# ========================================
# TEST 3 : AUTHENTIFICATION ET LOGOUT
# ========================================

def test_login_profile_and_revocation(client):

    response = login(client, "alice")

    assert response.status_code == 200

    token = response.json()["access_token"]

    headers = {
        "Authorization": f"Bearer {token}"
    }

    profile = client.get(
        "/auth/me",
        headers=headers
    )

    assert profile.status_code == 200
    assert profile.json()["role"] == "user"

    logout_response = client.post(
        "/auth/logout",
        headers=headers
    )

    assert logout_response.status_code == 200

    revoked_profile = client.get(
        "/auth/me",
        headers=headers
    )

    assert revoked_profile.status_code == 401


# ========================================
# TEST 4 : EXPIRATION DU TOKEN JWT
# ========================================

def test_expired_token(client):

    now = datetime.now(timezone.utc)

    expired_token = jwt.encode(
        {
            "sub": "1",
            "jti": "expired-test",
            "typ": "access",
            "iat": now - timedelta(hours=2),
            "nbf": now - timedelta(hours=2),
            "exp": now - timedelta(hours=1)
        },
        jwt_secret(),
        algorithm="HS256"
    )

    response = client.get(
        "/auth/me",
        headers={
            "Authorization": f"Bearer {expired_token}"
        }
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Session expired"
    assert response.headers["www-authenticate"] == "Bearer"


# ========================================
# TEST 5 : PERMISSIONS ADMIN
# ========================================

def test_permissions(client):

    response = login(client, "alice")

    assert response.status_code == 200

    token = response.json()["access_token"]

    headers = {
        "Authorization": f"Bearer {token}"
    }

    forbidden = client.get(
        "/tests/admin",
        headers=headers
    )

    assert forbidden.status_code == 403

    unauthorized = client.get(
        "/tests/admin"
    )

    assert unauthorized.status_code == 401
