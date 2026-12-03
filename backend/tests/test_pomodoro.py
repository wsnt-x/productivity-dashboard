from datetime import datetime, timedelta, timezone


def test_settings_defaults_and_update(client):
    settings = client.get("/api/pomodoro/settings").json()
    assert settings["workDuration"] == 25
    assert settings["shortBreakDuration"] == 5
    assert settings["longBreakDuration"] == 15
    assert settings["sessionsBeforeLongBreak"] == 4

    assert client.patch("/api/pomodoro/settings", json={"workDuration": 0}).status_code == 422

    updated = client.patch(
        "/api/pomodoro/settings",
        json={"workDuration": 50, "shortBreakDuration": 10},
    ).json()
    assert updated["workDuration"] == 50
    assert updated["shortBreakDuration"] == 10
    assert updated["longBreakDuration"] == 15
    assert updated["sessionsBeforeLongBreak"] == 4


def test_session_idempotency(client):
    client.post("/api/tasks", json={"id": "task-1", "title": "Задача"})

    payload = {
        "id": "session-1",
        "taskId": "task-1",
        "sessionType": "focus",
        "startedAt": "2026-12-01T09:00:00Z",
        "endedAt": "2026-12-01T09:25:00Z",
        "duration": 1500,
        "plannedDuration": 1500,
        "status": "completed",
    }

    first = client.post("/api/pomodoro/sessions", json=payload)
    assert first.status_code == 201

    second = client.post("/api/pomodoro/sessions", json=payload)
    assert second.status_code == 201
    assert second.json()["id"] == "session-1"

    sessions = client.get("/api/pomodoro/sessions").json()
    assert len(sessions) == 1
    assert sessions[0]["taskId"] == "task-1"


def test_session_validation(client):
    now = datetime.now(timezone.utc)
    invalid = client.post(
        "/api/pomodoro/sessions",
        json={
            "sessionType": "focus",
            "startedAt": (now + timedelta(minutes=5)).isoformat(),
            "endedAt": now.isoformat(),
            "duration": 1500,
            "plannedDuration": 1500,
        },
    )
    assert invalid.status_code == 422

    unknown_task = client.post(
        "/api/pomodoro/sessions",
        json={
            "sessionType": "focus",
            "taskId": "missing-task",
            "startedAt": (now - timedelta(minutes=25)).isoformat(),
            "endedAt": now.isoformat(),
            "duration": 1500,
            "plannedDuration": 1500,
        },
    )
    assert unknown_task.status_code == 201
    assert unknown_task.json()["taskId"] is None
