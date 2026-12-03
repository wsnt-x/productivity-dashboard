from dataclasses import dataclass
from datetime import datetime, timedelta
from math import ceil
from threading import Lock
from typing import Literal

from app.core.time import as_utc, utcnow
from app.schemas.pomodoro import PomodoroLiveStateOut, PomodoroLiveStateUpdate

ControlAction = Literal["pause", "resume", "stop"]
LiveStatus = Literal["idle", "work", "break"]

# A paused or manually-held session must keep receiving heartbeats from the
# web app. Older snapshots are treated as disconnected so foreign sites do not
# show a stale widget forever.
STALE_AFTER = timedelta(seconds=30)


@dataclass
class _LiveState:
    is_active: bool = False
    status: LiveStatus = "idle"
    ends_at: datetime | None = None
    remaining_seconds: int = 0
    updated_at: datetime | None = None
    pending_command: ControlAction | None = None


_lock = Lock()
_state = _LiveState()


def get_state() -> PomodoroLiveStateOut:
    with _lock:
        state = _state
        now = utcnow()

        if not state.is_active or state.status not in {"work", "break"}:
            return PomodoroLiveStateOut(
                is_active=False,
                time_left=0,
                status="idle",
                is_paused=False,
            )

        ends_at = as_utc(state.ends_at)
        if ends_at is not None:
            seconds = max(0, ceil((ends_at - now).total_seconds()))
            if seconds <= 0:
                return PomodoroLiveStateOut(
                    is_active=False,
                    time_left=0,
                    status="idle",
                    is_paused=False,
                )
            return PomodoroLiveStateOut(
                is_active=True,
                time_left=seconds,
                status=state.status,
                is_paused=False,
            )

        updated_at = as_utc(state.updated_at)
        is_stale = updated_at is None or now - updated_at > STALE_AFTER
        if is_stale or state.remaining_seconds <= 0:
            return PomodoroLiveStateOut(
                is_active=False,
                time_left=0,
                status="idle",
                is_paused=False,
            )

        return PomodoroLiveStateOut(
            is_active=True,
            time_left=state.remaining_seconds,
            status=state.status,
            is_paused=True,
        )


def update_state(payload: PomodoroLiveStateUpdate) -> PomodoroLiveStateOut:
    with _lock:
        _state.is_active = payload.is_active
        _state.status = payload.status
        _state.ends_at = as_utc(payload.ends_at)
        _state.remaining_seconds = payload.remaining_seconds
        _state.updated_at = utcnow()

    return get_state()


def queue_command(action: ControlAction) -> None:
    with _lock:
        _state.pending_command = action


def take_command() -> ControlAction | None:
    with _lock:
        command = _state.pending_command
        _state.pending_command = None
        return command
