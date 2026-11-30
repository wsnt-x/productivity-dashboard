from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.time import new_id
from app.models.pomodoro import FocusSettings, PomodoroSession
from app.models.task import Task
from app.schemas.pomodoro import (
    PomodoroSessionCreate,
    PomodoroSettingsUpdate,
)

DEFAULT_SETTINGS = {
    "work_duration": 25,
    "short_break_duration": 5,
    "long_break_duration": 15,
    "sessions_before_long_break": 4,
}


def get_settings(db: Session) -> FocusSettings:
    settings_row = db.get(FocusSettings, 1)
    if settings_row is None:
        settings_row = FocusSettings(id=1, **DEFAULT_SETTINGS)
        db.add(settings_row)
        db.commit()
        db.refresh(settings_row)
    return settings_row


def update_settings(db: Session, payload: PomodoroSettingsUpdate) -> FocusSettings:
    settings_row = get_settings(db)
    updates = payload.model_dump(exclude_unset=True)

    for field, value in updates.items():
        if value is not None:
            setattr(settings_row, field, value)

    db.commit()
    db.refresh(settings_row)
    return settings_row


def list_sessions(db: Session, limit: int = 500) -> list[PomodoroSession]:
    query = (
        select(PomodoroSession)
        .order_by(PomodoroSession.ended_at.desc())
        .limit(limit)
    )
    return list(db.scalars(query))


def create_session(db: Session, payload: PomodoroSessionCreate) -> PomodoroSession:
    if payload.id is not None:
        existing = db.get(PomodoroSession, payload.id)
        if existing is not None:
            return existing

    task_id = payload.task_id
    if task_id is not None and db.get(Task, task_id) is None:
        task_id = None

    data = payload.model_dump(exclude={"id", "task_id"})
    session = PomodoroSession(
        id=payload.id or new_id(),
        task_id=task_id,
        **data,
    )
    db.add(session)
    try:
        db.commit()
    except IntegrityError:
        # Two recovery requests for the same interval can race; keep the first one.
        db.rollback()
        existing = db.get(PomodoroSession, session.id)
        if existing is not None:
            return existing
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Не удалось сохранить сессию",
        ) from None
    db.refresh(session)
    return session
