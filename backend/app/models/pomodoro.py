from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.core.time import new_id, utcnow


class FocusSettings(Base):
    """Single-row table with the user's Pomodoro preferences."""

    __tablename__ = "focus_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    work_duration: Mapped[int] = mapped_column(Integer, default=25)
    short_break_duration: Mapped[int] = mapped_column(Integer, default=5)
    long_break_duration: Mapped[int] = mapped_column(Integer, default=15)
    sessions_before_long_break: Mapped[int] = mapped_column(Integer, default=4)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )


class PomodoroSession(Base):
    __tablename__ = "pomodoro_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    task_id: Mapped[str | None] = mapped_column(
        ForeignKey("tasks.id", ondelete="SET NULL"), nullable=True, index=True
    )
    session_type: Mapped[str] = mapped_column(String(20))
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ended_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    duration: Mapped[int] = mapped_column(Integer)
    planned_duration: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(20), default="completed")
