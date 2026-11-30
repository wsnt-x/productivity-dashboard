from datetime import date

from app.schemas.common import ApiModel


class DailyFocusPoint(ApiModel):
    date: date
    seconds: int


class DailyTaskPoint(ApiModel):
    date: date
    completed: int


class CategoryPoint(ApiModel):
    category: str
    seconds: int


class StatisticsOut(ApiModel):
    period: str
    period_start: date
    period_end: date
    focus_seconds: int
    session_count: int
    average_session_seconds: int
    completed_tasks: int
    open_tasks: int
    focus_by_day: list[DailyFocusPoint]
    tasks_by_day: list[DailyTaskPoint]
    categories: list[CategoryPoint]


class StatisticsResetOut(ApiModel):
    deleted_sessions: int


class HealthOut(ApiModel):
    status: str
