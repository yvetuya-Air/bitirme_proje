from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.core.config import get_settings
from app.database.connection import SessionLocal
from app.main import app
from app.models.research import ResearchBatch, ResearchParticipant, ResearchSession
from app.models.user import User
from app.services.research import PROTOCOL_VERSION, eer, wilson


@pytest.fixture(autouse=True)
def synthetic_notice(monkeypatch):
    settings = get_settings()
    for name in ("contact", "retention", "data_access", "backups_exports", "institutional_reference"):
        monkeypatch.setattr(settings, "pilot_" + name, "synthetic test only")
    monkeypatch.setattr(settings, "pilot_institutionally_validated", True)


def test_pilot_blocks_collection_until_ready_but_keeps_withdrawal(monkeypatch):
    with TestClient(app) as client:
        owner = account(client)
        enrol(client, owner)
        active = client.post("/research/sessions", headers=owner).json()
        monkeypatch.setattr(get_settings(), "pilot_contact", " ")
        monkeypatch.setattr(get_settings(), "pilot_institutionally_validated", False)
        state = client.get("/research/participation", headers=owner).json()
        assert not state["pilot"]["ready"]
        assert set(state["pilot"]["missing"]) == {"contact", "institutional_validation"}
        assert client.post("/research/consent", headers=owner,
                           json={"accepted": True, "version": PROTOCOL_VERSION}).status_code == 403
        assert client.post("/research/sessions", headers=owner).status_code == 403
        assert client.post(f"/research/sessions/{active['session_id']}/complete", headers=owner).status_code == 403
        assert client.post("/research/telemetry", headers=owner,
                           json={"session_id": active["session_id"], "batch_id": str(uuid4()),
                                 "mouse_events": [{"speed": 100}]}).status_code == 403
        assert client.delete("/research/participation", headers=owner).status_code == 204


def account(client, *, admin=False):
    username = f"study_{uuid4().hex[:12]}"
    credentials = {"username": username, "password": "test-only-study-password"}
    assert client.post("/auth/register", json=credentials).status_code == 201
    if admin:
        with SessionLocal() as db:
            user = db.scalar(select(User).where(User.username == username))
            user.role = "admin"
            db.commit()
    response = client.post("/auth/login", json=credentials)
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def enrol(client, headers):
    response = client.post("/research/consent", headers=headers,
                           json={"accepted": True, "version": PROTOCOL_VERSION})
    assert response.status_code == 200
    return response.json()["participant_id"]


def test_research_consent_isolation_retry_and_withdrawal():
    with TestClient(app) as client:
        owner, other = account(client), account(client)
        assert client.post("/research/sessions", headers=owner).status_code == 403
        assert client.post("/research/consent", headers=owner,
                           json={"accepted": False, "version": PROTOCOL_VERSION}).status_code == 422
        pseudonym = enrol(client, owner)
        assert enrol(client, owner) == pseudonym
        assert enrol(client, other) != pseudonym
        session = client.post("/research/sessions", headers=owner).json()
        session_id = session["session_id"]
        close = f"/research/sessions/{session_id}/complete"
        assert client.post("/research/sessions", headers=owner).json() == session
        assert client.post(close, headers=owner).status_code == 422
        assert client.post(close, headers=other).status_code == 404
        assert client.get("/research/participation", headers=other).json()["sessions"] == []
        assert client.get("/research/evaluation/test", headers=owner).status_code == 403

        packet = {"session_id": session_id, "batch_id": str(uuid4()),
                  "keyboard_events": [{"dwell_time": 100, "flight_time": 120}] * 5,
                  "mouse_events": [{"speed": 200}] * 5}
        assert client.post("/research/telemetry", headers=other, json=packet).status_code == 404
        for invalid in (
            {"keyboard_events": [{}], "mouse_events": [{}]},
            {"keyboard_events": [{"dwell_time": "12"}]},
            {"keyboard_events": [{"dwell_time": -1}]},
            {"keyboard_events": [{"dwell_time": 100, "key": "test"}]},
            {"mouse_events": [{"speed": 1, "x": 12345}]},
            {"mouse_events": [{"speed": 1000001}]},
        ):
            body = {**packet, "keyboard_events": [], "mouse_events": [], **invalid}
            assert client.post("/research/telemetry", headers=owner, json=body).status_code == 422
        assert client.get("/research/participation", headers=owner).json()["sessions"][0]["key_samples"] == 0
        assert client.get("/research/pilot", headers=owner).status_code == 403
        saved = client.post("/research/telemetry", headers=owner, json=packet)
        assert saved.status_code == 200 and saved.json()["eligible"]
        assert client.post("/research/telemetry", headers=owner, json=packet).json() == saved.json()
        assert client.post(close, headers=owner).json()["complete"]
        assert client.post("/research/telemetry", headers=owner,
                           json={**packet, "batch_id": str(uuid4())}).status_code == 409

        # Existing product telemetry is unaffected by research collection or withdrawal.
        assert client.get("/dashboard/summary", headers=owner).json()["sessions"] == 0
        normal_id = str(uuid4())
        assert client.post("/security/process-telemetry", headers=owner,
                           json={**packet, "session_id": normal_id}).status_code == 200
        assert client.delete("/research/participation", headers=owner).status_code == 204
        assert client.get("/research/participation", headers=owner).json()["participant_id"] is None
        assert client.get("/auth/me", headers=owner).status_code == 200
        assert client.get(f"/telemetry/sessions/{normal_id}/summary", headers=owner).status_code == 200
        with SessionLocal() as db:
            assert db.get(ResearchParticipant, pseudonym) is None
            assert db.get(ResearchSession, session_id) is None
            assert db.get(ResearchBatch, (session_id, packet["batch_id"])) is None


def test_research_fixed_partitions_and_evaluation():
    with TestClient(app) as client:
        admin = account(client, admin=True)
        empty = client.get("/research/evaluation/test", headers=admin).json()
        assert empty["status"] == "insufficient_data"
        assert empty["far"] is empty["frr"] is empty["eer"] is empty["histograms"] is None
        volunteers = [account(client) for _ in range(4)]
        test_sessions = []
        for index, headers in enumerate(volunteers):
            enrol(client, headers)
            for ordinal, split in enumerate(["train"] * 5 + ["validation", "test"], 1):
                state = client.post("/research/sessions", headers=headers).json()
                assert (state["ordinal"], state["split"]) == (ordinal, split)
                if split == "test":
                    test_sessions.append((headers, state["session_id"]))
                    continue
                finish_packet(client, headers, state["session_id"], 50 * 5 ** index)
        validation = client.get("/research/evaluation/validation", headers=admin).json()
        assert validation["status"] == "available"
        assert validation["far"]["estimate"] == validation["frr"]["estimate"] == 0
        assert validation["eer"]["estimate"] == 0
        assert validation["genuine_trials"] == validation["impostor_trials"] == 2
        assert sum(bin_["count"] for bin_ in validation["histograms"]["genuine"]) == 2
        assert client.get("/research/evaluation/test", headers=admin).json()["status"] == "insufficient_data"

        for headers, session_id in test_sessions:
            finish_packet(client, headers, session_id, 50_000)
            assert client.post("/research/sessions", headers=headers).status_code == 409
        progress = client.get("/research/pilot", headers=admin).json()
        complete = [item for item in progress["participants"] if len(item["sessions"]) == 7]
        assert len(complete) >= 4
        assert all(item["sessions"][-1]["completed_day_utc"] for item in complete)
        assert all("user_id" not in item and "username" not in item for item in progress["participants"])
        test_result = client.get("/research/evaluation/test", headers=admin).json()
        assert test_result["threshold"] == validation["threshold"] == 3.5
        assert test_result["frr"]["estimate"] == 1
        assert test_result["frr"]["n"] == 2
        assert test_result["frr"]["ci95"][1] == 1
        assert test_result["eer"]["estimate"] is not None
        assert client.get("/research/evaluation/validation", headers=admin).json() == validation

        assert client.delete("/research/participation", headers=volunteers[0]).status_code == 204
        assert client.get("/research/evaluation/test", headers=admin).json()["status"] == "insufficient_data"


def finish_packet(client, headers, session_id, value):
    batch = {"session_id": session_id, "batch_id": str(uuid4()),
             "keyboard_events": [{"dwell_time": value, "flight_time": value}] * 5,
             "mouse_events": [{"speed": value}] * 5}
    assert client.post("/research/telemetry", headers=headers, json=batch).status_code == 200
    assert client.post(f"/research/sessions/{session_id}/complete", headers=headers).status_code == 200


def test_equal_error_interpolation_and_small_sample_interval():
    assert eer([(0, 5), (1, 6)]) == 0
    assert eer([(5, 0), (6, 1)]) == 1
    assert eer([(2, 2), (2, 2)]) == 0.5
    interval = wilson(0, 2)
    assert interval["estimate"] == 0 and interval["ci95"][0] == 0
    assert interval["ci95"][1] > 0



def test_pilot_far_frr_threshold_boundary(monkeypatch):
    from app.services import research

    # At the locked boundary a trial is rejected, including an impostor trial.
    monkeypatch.setattr(research, "score_pairs", lambda _profiles: [(3.5, 3.499), (3.499, 3.5)])
    result = research.evaluate([None] * 4)
    assert result["threshold"] == 3.5
    for metric in ("far", "frr"):
        assert result[metric]["n"] == 2
        assert result[metric]["errors"] == 1
        assert result[metric]["estimate"] == 0.5
        low, high = result[metric]["ci95"]
        assert low < 0.5 < high
