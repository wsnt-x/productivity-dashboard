from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.statistics import StatisticsOut, StatisticsResetOut
from app.services import statistics_service

router = APIRouter(prefix="/statistics", tags=["statistics"])


@router.post("/reset", response_model=StatisticsResetOut)
def reset_statistics(db: Session = Depends(get_db)) -> StatisticsResetOut:
    deleted_sessions = statistics_service.reset_statistics(db)
    return StatisticsResetOut(deleted_sessions=deleted_sessions)


@router.get("/daily", response_model=StatisticsOut)
def daily_statistics(db: Session = Depends(get_db)) -> StatisticsOut:
    return statistics_service.get_statistics(db, "day")


@router.get("/weekly", response_model=StatisticsOut)
def weekly_statistics(db: Session = Depends(get_db)) -> StatisticsOut:
    return statistics_service.get_statistics(db, "week")


@router.get("/monthly", response_model=StatisticsOut)
def monthly_statistics(db: Session = Depends(get_db)) -> StatisticsOut:
    return statistics_service.get_statistics(db, "month")
