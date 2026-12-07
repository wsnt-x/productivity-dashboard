import io
import zipfile
from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from app.core.config import BASE_DIR

router = APIRouter(prefix="/extension", tags=["extension"])

EXTENSION_DIR_CANDIDATES = (
    BASE_DIR.parent / "extension",
    BASE_DIR / "extension",
    Path("/var/task/extension"),
    Path.cwd() / "extension",
)
ARCHIVE_NAME = "dayflow-focus-blocker.zip"
EXCLUDED_DIRECTORIES = {"tests", "scripts", "__MACOSX"}
EXCLUDED_SUFFIXES = {".zip", ".xpi"}


def _extension_dir() -> Path:
    for candidate in EXTENSION_DIR_CANDIDATES:
        if candidate.is_dir():
            return candidate
    return EXTENSION_DIR_CANDIDATES[0]


def _archive_entries() -> list[tuple[Path, str]]:
    extension_dir = _extension_dir()
    if not extension_dir.is_dir():
        raise HTTPException(status_code=404, detail="Extension source not found")

    entries: list[tuple[Path, str]] = []
    for path in sorted(extension_dir.rglob("*"), key=lambda item: item.as_posix()):
        if not path.is_file():
            continue

        relative = path.relative_to(extension_dir)
        if any(
            part.startswith(".") or part in EXCLUDED_DIRECTORIES
            for part in relative.parts
        ):
            continue
        if path.suffix.lower() in EXCLUDED_SUFFIXES:
            continue

        entries.append((path, relative.as_posix()))

    if not any(name == "manifest.json" for _, name in entries):
        raise HTTPException(status_code=500, detail="manifest.json is missing")

    return entries


@router.get("/download")
def download_extension() -> Response:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for path, name in _archive_entries():
            archive.write(path, name)

    return Response(
        content=buffer.getvalue(),
        media_type="application/zip",
        headers={
            "Content-Disposition": f'attachment; filename="{ARCHIVE_NAME}"',
            "Cache-Control": "no-cache",
        },
    )
