import sys
from pathlib import Path

# The FastAPI package uses absolute ``app.*`` imports and lives in backend/.
sys.path.insert(0, str(Path(__file__).resolve().parent / "backend"))

from app.main import app  # noqa: E402
