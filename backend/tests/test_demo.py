from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app.database.connection import SessionLocal
from app.main import app
from app.models.behavior import BehavioralFeatures
from app.models.domain import AuditLog, BehavioralAnalysis, TelemetrySession
from app.models.research import ResearchBatch, ResearchParticipant, ResearchSession
from app.models.user import User


def snapshot():
    tables = (User, TelemetrySession, BehavioralFeatures, BehavioralAnalysis, AuditLog,
              ResearchParticipant, ResearchSession, ResearchBatch)
    with SessionLocal() as db:
        return tuple(db.scalar(select(func.count()).select_from(table)) for table in tables)


def test_demo_is_repeatable_authenticated_and_isolated():
    with TestClient(app) as client:
        assert client.get("/demo/timeline").status_code == 401
        credentials = {"username": f"demo_test_{uuid4().hex[:10]}", "password": uuid4().hex}
        assert client.post("/auth/register", json=credentials).status_code == 201
        token = client.post("/auth/login", json=credentials).json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        before = snapshot()
        dashboard = client.get("/dashboard/summary", headers=headers).json()
        research = client.get("/research/participation", headers=headers).json()
        audit = client.get("/audit-logs/", headers=headers).json()

        response = client.get("/demo/timeline", headers=headers)
        assert response.status_code == 200
        demo = response.json()
        assert demo == client.get("/demo/timeline", headers=headers).json()
        assert demo["mode"] == "DEMO"
        assert demo["seed"] == 731
        assert demo["threshold"] == 3.5
        assert credentials["username"] not in response.text
        assert [item["analysis"]["behavioral_status"] for item in demo["sessions"]] == (
            ["INSUFFICIENT_DATA"] + ["LEARNING"] * 5 + ["CONSISTENT", "CONSISTENT", "POTENTIAL_ANOMALY"]
        )
        regular, fast, slow = demo["sessions"][-3:]
        assert [item["scenario"] for item in (regular, fast, slow)] == ["regular", "fast", "slow_irregular"]
        for item in (regular, fast, slow):
            assert item["analysis"]["baseline_sessions"] == 5
            assert item["analysis"]["feature_comparison"].keys() == item["features"].keys()
            for key, feature in item["analysis"]["feature_comparison"].items():
                assert feature["historical_median"] == regular["analysis"]["feature_comparison"][key]["historical_median"]
                assert feature["historical_mad"] >= 0
                assert feature["normalization_scale"] >= 1
                assert (feature["deviation"] >= 3.5) == (key in item["analysis"]["unusual_features"])
        assert len(slow["analysis"]["unusual_features"]) >= 2
        assert "confidence" not in response.text
        for item in demo["sessions"]:
            assert client.get(f"/telemetry/sessions/{item['id']}/summary", headers=headers).status_code == 404

        assert snapshot() == before
        assert client.get("/dashboard/summary", headers=headers).json() == dashboard
        assert client.get("/research/participation", headers=headers).json() == research
        assert client.get("/audit-logs/", headers=headers).json() == audit
