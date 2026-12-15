from fastapi.testclient import TestClient
from app.main import app

@app.get('/tests/internal-error', include_in_schema=False)
def raise_internal_error():
    raise RuntimeError('test internal error')


def test_internal_error_remains_visible_to_react():
    with TestClient(app) as client:
        response = client.get('/tests/internal-error', headers={'Origin': 'http://127.0.0.1:5173'})
    assert response.status_code == 500
    assert response.json()['detail'] == 'Internal server error'
    assert response.json()['reference']
    assert response.headers['access-control-allow-origin'] == 'http://127.0.0.1:5173'

