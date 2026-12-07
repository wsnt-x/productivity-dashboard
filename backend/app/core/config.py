import os
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]
# Vercel Functions have a read-only bundle; use the writable ephemeral /tmp.
DEFAULT_DATABASE_PATH = Path("/tmp/dayflow.db") if os.getenv("VERCEL") else BASE_DIR / "dayflow.db"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Dayflow API"
    database_url: str = f"sqlite:///{DEFAULT_DATABASE_PATH}"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
