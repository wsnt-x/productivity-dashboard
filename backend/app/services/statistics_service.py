from datetime import date, datetime, time, timedelta, timezone, tzinfo

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models.pomodoro import PomodoroSession
from app.models.task import Task
from app.schemas.statistics import (
    CategoryPoint,
    DailyFocusPoint,
    DailyTaskPoint,
    StatisticsOut,
)

PERIOD_DAYS = {"day": 1, "week": 7, "month": 30}


def reset_statistics(db: Session) -> int:
    """Deletes the Pomodoro history used by statistics; tasks stay untouched."""
    result = db.execute(delete(PomodoroSession))
    db.commit()
    return result.rowcount or 0


def _local_timezone() -> tzinfo | None:
    return datetime.now().astimezone().tzinfo


def _day_bounds_utc_naive(day: date) -> tuple[datetime, datetime]:
    """Returns [start, end) of a local calendar day converted to naive UTC."""
    tz = _local_timezone()
    start_local = datetime.combine(day, time.min, tzinfo=tz)
    end_local = start_local + timedelta(days=1)
    return (
        start_local.astimezone(timezone.utc).replace(tzinfo=None),
        end_local.astimezone(timezone.utc).replace(tzinfo=None),
    )


def _as_naive_utc(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value
    return value.astimezone(timezone.utc).replace(tzinfo=None)


def get_statistics(db: Session, period: str, today: date | None = None) -> StatisticsOut:
    if period not in PERIOD_DAYS:
        raise ValueError(f"Unknown statistics period: {period}")

    today = today or date.today()
    days = PERIOD_DAYS[period]
    start_day = today - timedelta(days=days - 1)
    start_dt, _ = _day_bounds_utc_naive(start_day)
    _, end_dt = _day_bounds_utc_naive(today)

    sessions = list(
        db.scalars(
            select(PomodoroSession).where(
                PomodoroSession.session_type == "focus",
                PomodoroSession.status == "completed",
                PomodoroSession.ended_at >= start_dt,
                PomodoroSession.ended_at < end_dt,
            )
        )
    )
    tasks = list(db.scalars(select(Task)))

    day_list = [start_day + timedelta(days=offset) for offset in range(days)]
    focus_by_day: list[DailyFocusPoint] = []
    tasks_by_day: list[DailyTaskPoint] = []

    for day in day_list:
        day_start, day_end = _day_bounds_utc_naive(day)
        focus_by_day.append(
            DailyFocusPoint(
                date=day,
                seconds=sum(
                    session.duration
                    for session in sessions
                    if session.ended_at is not None
                    and day_start <= session.ended_at < day_end
                ),
            )
        )
        tasks_by_day.append(
            DailyTaskPoint(
                date=day,
                completed=sum(
                    1
                    for task in tasks
                    if (completed_at := _as_naive_utc(task.completed_at)) is not None
                    and day_start <= completed_at < day_end
                ),
            )
        )

    categories_by_task = {task.id: task.category for task in tasks}
    category_totals: dict[str, int] = {}
    for session in sessions:
        category = categories_by_task.get(session.task_id) or "Без категории"
        category_totals[category] = category_totals.get(category, 0) + session.duration

    total_seconds = sum(session.duration for session in sessions)
    completed_tasks = sum(point.completed for point in tasks_by_day)

    return StatisticsOut(
        period=period,
        period_start=start_day,
        period_end=today,
        focus_seconds=total_seconds,
        session_count=len(sessions),
        average_session_seconds=(
            round(total_seconds / len(sessions)) if sessions else 0
        ),
        completed_tasks=completed_tasks,
        open_tasks=sum(1 for task in tasks if task.status != "completed"),
        focus_by_day=focus_by_day,
        tasks_by_day=tasks_by_day,
        categories=[
            CategoryPoint(category=category, seconds=seconds)
            for category, seconds in sorted(
                category_totals.items(), key=lambda item: item[1], reverse=True
            )
        ],
    )
