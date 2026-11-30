import os
import tempfile

TEMP_DIR = tempfile.mkdtemp(prefix="dayflow-tests-")
os.environ["DATABASE_URL"] = f"sqlite:///{TEMP_DIR}/dayflow-test.db"
os.environ["CORS_ORIGINS"] = "http://localhost:5173"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def database():
    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)


@pytest.fixture(autouse=True)
def clean_database(database):
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture()
def client(clean_database):
    with TestClient(app) as test_client:
        yield test_client
