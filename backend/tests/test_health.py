from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health():
    response = client.get('/health')
    assert response.status_code == 200
    assert response.json() == {'status': 'ok', 'database': 'connected'}


def test_docs():
    assert client.get('/docs').status_code == 200
    assert client.get('/openapi.json').status_code == 200


def test_cors():
    response = client.options('/health', headers={
        'Origin': 'http://localhost:5173',
        'Access-Control-Request-Method': 'GET',
    })
    assert response.headers.get('access-control-allow-origin') == 'http://localhost:5173'
