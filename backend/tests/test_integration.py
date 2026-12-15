from uuid import uuid4

from fastapi.testclient import TestClient
from app.main import app

def test_integrated_endpoints():
    with TestClient(app) as c:
        assert c.get('/').status_code == 200
        assert c.get('/health').status_code == 200
        assert c.get('/docs').status_code == 200
        assert c.get('/projects/').status_code == 401
        assert c.post('/security/process-telemetry',json={'session_id':'session123','keyboard_events':[{'event':'keydown'}]}).status_code == 401
        username='integration_runner'
        assert c.post('/auth/register',json={'username':username,'password':'safe-development-test-123'}).status_code in (201,409)
        token=c.post('/auth/login',json={'username':username,'password':'safe-development-test-123'}).json()['access_token']
        h={'Authorization':f'Bearer {token}'}
        project=c.post('/projects/',json={'name':'Test project'},headers=h)
        assert project.status_code == 201,project.text
        pid=project.json()['id']
        assert len(c.get('/projects/',headers=h).json())>=1
        assert c.post('/projects/vote',json={'project_id':pid},headers=h).status_code == 200
        assert c.post('/projects/vote',json={'project_id':pid},headers=h).status_code == 409
        r=c.post('/security/process-telemetry',json={'session_id':'session123','keyboard_events':[{'event':'keydown','dwell_time':100}],'mouse_events':[{'event':'mousemove','x':4,'y':6,'speed':100}]},headers=h)
        assert r.status_code == 200,r.text
        assert r.json()['session_state']=='UNKNOWN'
        assert c.get('/dashboard/summary',headers=h).json()['events_analyzed']==2
        assert c.get('/telemetry/sessions/session123/summary',headers=h).status_code==200
        assert c.get('/audit-logs/',headers=h).json()['total']>=3
        v=c.post('/auth/verify-interactive-liveness',json={'session_id':'session123'},headers=h)
        assert v.status_code==200 and v.json()['verification_status']=='UNAVAILABLE'

def test_shared_session_batch_retries_and_account_isolation():
    with TestClient(app) as client:
        def create_account():
            account = {"username": f"user_{uuid4().hex[:12]}", "password": "integration-test-passphrase"}
            assert client.post("/auth/register", json=account).status_code == 201
            token = client.post("/auth/login", json=account).json()["access_token"]
            return {"Authorization": f"Bearer {token}"}

        owner = create_account()
        other = create_account()
        session_id = str(uuid4())
        endpoint = "/security/process-telemetry"
        keyboard = {
            "session_id": session_id,
            "batch_id": str(uuid4()),
            "typing_speed_wpm": 30,
            "keyboard_events": [{"dwell_time_ms": 75, "flight_time_ms": 120}] * 5,
        }
        first = client.post(endpoint, json=keyboard, headers=owner)
        assert first.status_code == 200
        assert first.json()["behavioral_status"] == "INSUFFICIENT_DATA"
        assert first.json()["batch_measurements"]["typing_speed_wpm"] == 30
        assert client.post(endpoint, json=keyboard, headers=owner).json() == first.json()

        mouse = {
            "session_id": session_id,
            "batch_id": str(uuid4()),
            "mouse_events": [{"speed": 200, "acceleration": 50, "direction_change": 45}] * 5
                            + [{"click_interval_ms": 350}],
        }
        assert client.post(endpoint, json=mouse, headers=other).status_code == 403
        second = client.post(endpoint, json=mouse, headers=owner)
        assert second.status_code == 200
        assert second.json()["behavioral_status"] == "LEARNING"
        assert second.json()["batch_measurements"]["click_interval_ms"] == 350

        summary_url = f"/telemetry/sessions/{session_id}/summary"
        detail = client.get(summary_url, headers=owner).json()
        assert (detail["keyboard_events"], detail["mouse_events"]) == (5, 6)
        assert detail["behavioral_status"] == "LEARNING"
        assert client.get(summary_url, headers=other).status_code == 404
        dashboard = client.get("/dashboard/summary", headers=owner).json()
        assert (dashboard["sessions"], dashboard["analyses"], dashboard["potential_anomalies"]) == (1, 0, 0)
        assert dashboard["history"][0]["average_dwell_ms"] == 75
        audit = client.get("/audit-logs/", headers=owner).json()["items"]
        assert sum(entry["session_id"] == session_id for entry in audit) == 2
        assert client.get("/dashboard/summary", headers=other).json()["sessions"] == 0

        verification = client.post("/auth/verify-interactive-liveness", json={"session_id": session_id}, headers=owner)
        assert verification.json()["verification_status"] == "UNAVAILABLE"
        assert verification.json()["behavioral_status"] == "LEARNING"
