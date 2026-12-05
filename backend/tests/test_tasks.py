def test_task_lifecycle(client):
    response = client.post(
        "/api/tasks",
        json={
            "id": "task-1",
            "title": "  Написать отчёт  ",
            "priority": "high",
            "dueDate": "2026-12-01",
            "category": "Работа",
        },
    )
    assert response.status_code == 201

    created = response.json()
    assert created["title"] == "Написать отчёт"
    assert created["status"] == "todo"
    assert created["completedAt"] is None
    assert created["dueDate"] == "2026-12-01"

    duplicate = client.post("/api/tasks", json={"id": "task-1", "title": "Дубль"})
    assert duplicate.status_code == 409

    listed = client.get("/api/tasks").json()
    assert [task["id"] for task in listed] == ["task-1"]

    completed = client.patch("/api/tasks/task-1", json={"status": "completed"}).json()
    assert completed["completedAt"] is not None

    reopened = client.patch("/api/tasks/task-1", json={"status": "todo"}).json()
    assert reopened["completedAt"] is None

    updated = client.patch("/api/tasks/task-1", json={"title": "Новый заголовок"}).json()
    assert updated["title"] == "Новый заголовок"

    assert client.patch("/api/tasks/task-1", json={"title": "   "}).status_code == 422
    assert client.delete("/api/tasks/task-1").status_code == 204
    assert client.get("/api/tasks/task-1").status_code == 404


def test_task_import_rejects_invalid_url(client):
    response = client.post(
        "/api/tasks/import-tasks",
        json={"url": "https://math-ege.sdamgia.ru/test"},
    )

    assert response.status_code == 400
    assert "ID" in response.json()["detail"]
