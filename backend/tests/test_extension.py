import io
import zipfile


def test_extension_download_archive(client):
    response = client.get("/api/extension/download")

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/zip"
    assert "dayflow-focus-blocker.zip" in response.headers["content-disposition"]

    with zipfile.ZipFile(io.BytesIO(response.content)) as archive:
        names = archive.namelist()

    assert "manifest.json" in names
    assert "background.js" in names
    assert "content-script.js" in names
    assert not any(name.startswith("tests/") for name in names)
    assert not any(name.startswith("scripts/") for name in names)
    assert not any(name.endswith((".zip", ".xpi")) for name in names)
