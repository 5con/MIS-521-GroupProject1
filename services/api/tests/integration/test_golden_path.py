from pathlib import Path

from fastapi.testclient import TestClient

from app.main import app


DB_FILES = [
    Path("services/api/clearlane.db"),
    Path("services/api/clearlane.db-shm"),
    Path("services/api/clearlane.db-wal"),
]


def reset_db() -> None:
    for file_path in DB_FILES:
        if file_path.exists():
            file_path.unlink()


def test_candidate_golden_path() -> None:
    reset_db()

    with TestClient(app) as client:
        login = client.post(
            "/v1/auth/login",
            json={"email": "jordan@clearlane.dev", "password": "demo1234"},
        )
        assert login.status_code == 200
        csrf_token = login.json()["data"]["csrfToken"]

        discover = client.get("/v1/discover/jobs")
        assert discover.status_code == 200
        items = discover.json()["data"]["items"]
        assert len(items) >= 2
        # Jordan is already seeded as an applicant on the full-stack role; use another job for this path.
        first_job = next(
            (
                item
                for item in items
                if "Brand Designer" in item.get("title", "")
            ),
            None,
        )
        assert first_job is not None

        apply_response = client.post(
            "/v1/applications",
            json={
                "jobId": first_job["jobId"],
                "coverNote": "Strong fit for the trust-heavy product wedge.",
                "sourceLabel": first_job["placement"],
            },
            headers={"X-CSRF-Token": csrf_token},
        )
        assert apply_response.status_code == 200
        assert apply_response.json()["data"]["status"] == "submitted"

        dispute_response = client.post(
            "/v1/disputes",
            json={
                "jobId": first_job["jobId"],
                "retrievalRecordId": first_job["retrievalRecordId"],
                "category": "wrong_explanation",
                "summary": "The explanation over-weighted search language.",
                "context": {"correlationId": first_job["correlationId"]},
            },
            headers={"X-CSRF-Token": csrf_token},
        )
        assert dispute_response.status_code == 200
        assert dispute_response.json()["data"]["status"] == "open"


def test_operator_can_update_config() -> None:
    with TestClient(app) as client:
        login = client.post(
            "/v1/auth/login",
            json={"email": "riley@clearlane.dev", "password": "demo1234"},
        )
        assert login.status_code == 200
        csrf_token = login.json()["data"]["csrfToken"]

        response = client.patch(
            "/v1/ops/config",
            json={
                "lexicalWeight": 0.6,
                "semanticWeight": 0.3,
                "structuredWeight": 0.1,
                "denseEnabled": False,
                "llmFitWeight": 0,
                "explanationMode": "grounded_only",
            },
            headers={"X-CSRF-Token": csrf_token},
        )
        assert response.status_code == 200
        assert response.json()["data"]["denseEnabled"] is False
