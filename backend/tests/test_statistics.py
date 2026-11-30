from datetime import date, datetime, timedelta, timezone


def test_daily_statistics_uses_real_sessions_and_tasks(client):
    client.post(
        "/api/tasks",
        json={
            "id": "task-1",
            "title": "Подготовить отчёт",
            "category": "Работа",
        },
    )
    client.patch("/api/tasks/task-1", json={"status": "completed"})

    now = datetime.now(timezone.utc)
    session = client.post(
        "/api/pomodoro/sessions",
        json={
            "id": "session-1",
            "taskId": "task-1",
            "sessionType": "focus",
            "startedAt": (now - timedelta(minutes=25)).isoformat(),
            "endedAt": now.isoformat(),
            "duration": 1500,
            "plannedDuration": 1500,
            "status": "completed",
        },
    )
    assert session.status_code == 201

    daily = client.get("/api/statistics/daily").json()
    assert daily["focusSeconds"] == 1500
    assert daily["sessionCount"] == 1
    assert daily["averageSessionSeconds"] == 1500
    assert daily["completedTasks"] == 1
    assert daily["openTasks"] == 0
    assert daily["categories"] == [{"category": "Работа", "seconds": 1500}]
    assert daily["periodEnd"] == date.today().isoformat()

    weekly = client.get("/api/statistics/weekly").json()
    assert len(weekly["focusByDay"]) == 7
    assert len(weekly["tasksByDay"]) == 7
    assert weekly["focusSeconds"] == 1500
    assert weekly["focusByDay"][-1]["date"] == date.today().isoformat()

    monthly = client.get("/api/statistics/monthly").json()
    assert len(monthly["focusByDay"]) == 30
