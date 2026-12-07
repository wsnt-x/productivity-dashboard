import logging
from contextlib import asynccontextmanager
from collections.abc import AsyncIterator
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv

import app.models  # noqa: F401  (registers ORM models on Base.metadata)
from app.core.config import BASE_DIR, settings
from app.core.database import Base, SessionLocal, engine
from app.routers import blocker, extension, pomodoro, statistics, tasks
from app.schemas.statistics import HealthOut
from app.services import pomodoro_service

load_dotenv(BASE_DIR / ".env")

API_PREFIX = "/api"
STATIC_DIR = BASE_DIR / "static"
try:
    STATIC_DIR.mkdir(parents=True, exist_ok=True)
except OSError:
    # Vercel's deployment bundle is read-only.
    STATIC_DIR = Path("/tmp/dayflow-static")
    STATIC_DIR.mkdir(parents=True, exist_ok=True)
logger = logging.getLogger("dayflow.api")


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    # Removed features (calendar, reminders, Trello) must not leave tables behind.
    with engine.begin() as connection:
        for table in ("reminders", "events", "trello_task_links", "trello_connections"):
            connection.exec_driver_sql(f"DROP TABLE IF EXISTS {table}")

    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        pomodoro_service.get_settings(db)
    yield


def create_app() -> FastAPI:
    application = FastAPI(title=settings.app_name, version="0.1.0", lifespan=lifespan)

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_origin_regex=r"(chrome|moz)-extension://.*",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.exception_handler(Exception)
    async def unhandled_exception(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse(
            status_code=500,
            content={"detail": "Внутренняя ошибка сервера"},
        )

    @application.get(f"{API_PREFIX}/health", response_model=HealthOut, tags=["health"])
    def health() -> HealthOut:
        return HealthOut(status="ok")

    application.include_router(tasks.router, prefix=API_PREFIX)
    application.include_router(pomodoro.router, prefix=API_PREFIX)
    application.include_router(statistics.router, prefix=API_PREFIX)
    application.include_router(blocker.router, prefix=API_PREFIX)
    application.include_router(extension.router, prefix=API_PREFIX)

    application.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

    return application


app = create_app()
