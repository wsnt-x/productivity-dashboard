from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.pomodoro import (
    PomodoroControlIn,
    PomodoroControlOut,
    PomodoroLiveStateOut,
    PomodoroLiveStateUpdate,
    PomodoroSessionCreate,
    PomodoroSessionOut,
    PomodoroSettingsOut,
    PomodoroSettingsUpdate,
)
from app.services import pomodoro_live_service, pomodoro_service

router = APIRouter(prefix="/pomodoro", tags=["pomodoro"])


@router.get("/settings", response_model=PomodoroSettingsOut)
def get_settings(db: Session = Depends(get_db)) -> PomodoroSettingsOut:
    return pomodoro_service.get_settings(db)


@router.patch("/settings", response_model=PomodoroSettingsOut)
def update_settings(
    payload: PomodoroSettingsUpdate, db: Session = Depends(get_db)
) -> PomodoroSettingsOut:
    return pomodoro_service.update_settings(db, payload)


@router.put(
    "/state", response_model=PomodoroLiveStateOut, response_model_by_alias=False
)
def update_live_state(payload: PomodoroLiveStateUpdate) -> PomodoroLiveStateOut:
    return pomodoro_live_service.update_state(payload)


@router.get(
    "/state", response_model=PomodoroLiveStateOut, response_model_by_alias=False
)
def get_live_state() -> PomodoroLiveStateOut:
    return pomodoro_live_service.get_state()


@router.post("/control", response_model=PomodoroControlOut)
def queue_control(payload: PomodoroControlIn) -> PomodoroControlOut:
    pomodoro_live_service.queue_command(payload.action)
    return PomodoroControlOut(command=payload.action)


@router.get("/control", response_model=PomodoroControlOut)
def take_control() -> PomodoroControlOut:
    return PomodoroControlOut(command=pomodoro_live_service.take_command())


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
