from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_recommend_endpoint_returns_valid_mix():
    response = client.post(
        "/ai/recommend",
        json={
            "amount": 700,
            "atmId": "ATM-001",
            "inventory": {"notes_100": 10, "notes_200": 10, "notes_500": 10},
        },
    )

    assert response.status_code == 200
    data = response.json()
    total = data["notes_100"] * 100 + data["notes_200"] * 200 + data["notes_500"] * 500
    assert total == 700
    assert 0 <= data["riskScore"] <= 1
