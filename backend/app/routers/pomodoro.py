from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.pomodoro import (
    PomodoroSessionCreate,
    PomodoroSessionOut,
    PomodoroSettingsOut,
    PomodoroSettingsUpdate,
)
from app.services import pomodoro_service

router = APIRouter(prefix="/pomodoro", tags=["pomodoro"])


@router.get("/settings", response_model=PomodoroSettingsOut)
def get_settings(db: Session = Depends(get_db)) -> PomodoroSettingsOut:
    return pomodoro_service.get_settings(db)


@router.patch("/settings", response_model=PomodoroSettingsOut)
def update_settings(
    payload: PomodoroSettingsUpdate, db: Session = Depends(get_db)
) -> PomodoroSettingsOut:
    return pomodoro_service.update_settings(db, payload)


@router.get("/sessions", response_model=list[PomodoroSessionOut])
def list_sessions(limit: int = 500, db: Session = Depends(get_db)) -> list[PomodoroSessionOut]:
    return pomodoro_service.list_sessions(db, limit=min(max(limit, 1), 2000))


@router.post(
    "/sessions", response_model=PomodoroSessionOut, status_code=status.HTTP_201_CREATED
)
def create_session(
    payload: PomodoroSessionCreate, db: Session = Depends(get_db)
) -> PomodoroSessionOut:
    return pomodoro_service.create_session(db, payload)
