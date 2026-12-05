import logging

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.core.database import get_db
from app.schemas.task import TaskCreate, TaskOut, TaskUpdate
from app.services import task_service
from app.services.sdamgia_parser import SdamgiaImportError, parse_tasks_from_url

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/tasks", tags=["tasks"])


class ImportTasksRequest(BaseModel):
    url: str


def _error_detail(exc: Exception) -> str:
    message = str(exc).strip()
    return message or exc.__class__.__name__


@router.post("/import-tasks")
async def import_tasks(payload: ImportTasksRequest) -> list[dict]:
    try:
        return await run_in_threadpool(parse_tasks_from_url, payload.url)
    except ValueError as exc:
        logger.warning("Sdamgia import validation failed: %s", exc)
        raise HTTPException(status_code=400, detail=_error_detail(exc)) from exc
    except SdamgiaImportError as exc:
        logger.warning("Sdamgia import failed: %s", exc)
        raise HTTPException(status_code=400, detail=_error_detail(exc)) from exc
    except Exception as exc:
        logger.exception("Unexpected sdamgia import error")
        raise HTTPException(status_code=500, detail=_error_detail(exc)) from exc


@router.get("", response_model=list[TaskOut])
def list_tasks(db: Session = Depends(get_db)) -> list[TaskOut]:
    return task_service.list_tasks(db)


@router.get("/{task_id}", response_model=TaskOut)
def get_task(task_id: str, db: Session = Depends(get_db)) -> TaskOut:
    return task_service.get_task(db, task_id)


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(payload: TaskCreate, db: Session = Depends(get_db)) -> TaskOut:
    return task_service.create_task(db, payload)


@router.patch("/{task_id}", response_model=TaskOut)
def update_task(
    task_id: str, payload: TaskUpdate, db: Session = Depends(get_db)
) -> TaskOut:
    return task_service.update_task(db, task_id, payload)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: str, db: Session = Depends(get_db)) -> None:
    task_service.delete_task(db, task_id)
