from datetime import datetime, timedelta, timezone


def test_sites_management(client):
    created = client.post(
        "/api/blocker/sites", json={"domain": "https://www.YouTube.com/watch?v=abc"}
    )
    assert created.status_code == 201
    assert created.json()["domain"] == "youtube.com"

    duplicate = client.post("/api/blocker/sites", json={"domain": "youtube.com"})
    assert duplicate.status_code == 409

    invalid = client.post("/api/blocker/sites", json={"domain": "not a domain"})
    assert invalid.status_code == 400

    reddit = client.post("/api/blocker/sites", json={"domain": "reddit.com"})
    assert reddit.status_code == 201

    sites = client.get("/api/blocker/sites").json()
    assert [site["domain"] for site in sites] == ["reddit.com", "youtube.com"]

    disabled = client.patch(
        f"/api/blocker/sites/{created.json()['id']}", json={"isActive": False}
    )
    assert disabled.status_code == 200
    assert disabled.json()["isActive"] is False
    assert client.get("/api/blocker/state").json()["sites"] == ["reddit.com"]

    assert client.delete(f"/api/blocker/sites/{reddit.json()['id']}").status_code == 204
    assert len(client.get("/api/blocker/sites").json()) == 1


def test_blocking_sources_and_state(client):
    client.post("/api/blocker/sites", json={"domain": "youtube.com"})

    state = client.get("/api/blocker/state").json()
    assert state["blocking"] is False
    assert state["blockOnFocus"] is True
    assert state["sites"] == ["youtube.com"]

    manual = client.post("/api/blocker/activate", json={"minutes": 30}).json()
    assert manual["blocking"] is True
    assert manual["source"] == "manual"
    manual_until = datetime.fromisoformat(manual["activeUntil"])
    assert manual_until > datetime.now(timezone.utc)

    focus_until = (datetime.now(timezone.utc) + timedelta(hours=2)).isoformat()
    focus = client.post(
        "/api/blocker/activate", json={"until": focus_until, "source": "focus"}
    ).json()
    assert focus["source"] == "manual"
    assert datetime.fromisoformat(focus["activeUntil"]) == manual_until

    assert (
        client.post("/api/blocker/deactivate", json={"source": "focus"}).json()["blocking"]
        is True
    )
    assert client.post("/api/blocker/deactivate", json={}).json()["blocking"] is False

    focus = client.post(
        "/api/blocker/activate", json={"minutes": 10, "source": "focus"}
    ).json()
    assert focus["source"] == "focus"
    assert (
        client.post("/api/blocker/deactivate", json={"source": "focus"}).json()["blocking"]
        is False
    )

    settings = client.patch(
        "/api/blocker/settings", json={"blockOnFocus": False}
    ).json()
    assert settings["blockOnFocus"] is False

    invalid = client.post("/api/blocker/activate", json={})
    assert invalid.status_code == 422
