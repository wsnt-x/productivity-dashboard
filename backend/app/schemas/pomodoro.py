from enum import Enum
from typing import Literal

from pydantic import Field, model_validator

from app.schemas.common import ApiModel, UtcDatetime


class SessionType(str, Enum):
    focus = "focus"
    short_break = "short_break"
    long_break = "long_break"


class SessionStatus(str, Enum):
    completed = "completed"
    skipped = "skipped"


class PomodoroSettingsOut(ApiModel):
    work_duration: int
    short_break_duration: int
    long_break_duration: int
    sessions_before_long_break: int
    updated_at: UtcDatetime


class PomodoroSettingsUpdate(ApiModel):
    work_duration: int | None = Field(default=None, ge=1, le=180)
    short_break_duration: int | None = Field(default=None, ge=1, le=60)
    long_break_duration: int | None = Field(default=None, ge=1, le=120)
    sessions_before_long_break: int | None = Field(default=None, ge=1, le=12)


class PomodoroSessionCreate(ApiModel):
    id: str | None = Field(default=None, max_length=36)
    task_id: str | None = Field(default=None, max_length=36)
    session_type: SessionType
    started_at: UtcDatetime
    ended_at: UtcDatetime
    duration: int = Field(ge=0)
    planned_duration: int = Field(ge=0)
    status: SessionStatus = SessionStatus.completed

    @model_validator(mode="after")
    def validate_range(self) -> "PomodoroSessionCreate":
        if self.ended_at <= self.started_at:
            raise ValueError("Время окончания должно быть позже времени начала")
        return self


class PomodoroSessionOut(ApiModel):
    id: str
    task_id: str | None
    session_type: SessionType
    started_at: UtcDatetime
    ended_at: UtcDatetime
    duration: int
    planned_duration: int
    status: SessionStatus


PomodoroLiveStatus = Literal["idle", "work", "break"]


class PomodoroLiveStateUpdate(ApiModel):
    """Live timer snapshot pushed by the Dayflow web app."""

    is_active: bool = False
    status: PomodoroLiveStatus = "idle"
    ends_at: UtcDatetime | None = None
    remaining_seconds: int = Field(default=0, ge=0)


class PomodoroLiveStateOut(ApiModel):
    is_active: bool
    time_left: int
    status: PomodoroLiveStatus
    is_paused: bool = False


class PomodoroControlIn(ApiModel):
    action: Literal["pause", "resume", "stop"]


class PomodoroControlOut(ApiModel):
    command: Literal["pause", "resume", "stop"] | None = None
