from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.time import new_id, utcnow
from app.models.task import Task
from app.schemas.task import TaskCreate, TaskStatus, TaskUpdate


def list_tasks(db: Session) -> list[Task]:
    return list(db.scalars(select(Task).order_by(Task.created_at.desc())))


def get_task(db: Session, task_id: str) -> Task:
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Задача не найдена")
    return task


def create_task(db: Session, payload: TaskCreate) -> Task:
    if payload.id is not None and db.get(Task, payload.id) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Задача с таким id уже существует",
        )

    data = payload.model_dump(exclude={"id"})
    task = Task(
        id=payload.id or new_id(),
        completed_at=utcnow() if data["status"] == TaskStatus.completed.value else None,
        **data,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def update_task(db: Session, task_id: str, payload: TaskUpdate) -> Task:
    task = get_task(db, task_id)
    updates = payload.model_dump(exclude_unset=True)

    if not updates:
        return task

    new_status = updates.get("status")
    if new_status is not None and new_status != task.status:
        updates["completed_at"] = (
            utcnow() if new_status == TaskStatus.completed.value else None
        )

    for field, value in updates.items():
        setattr(task, field, value)

    task.updated_at = utcnow()
    db.commit()
    db.refresh(task)
    return task


def delete_task(db: Session, task_id: str) -> None:
    task = get_task(db, task_id)
    db.delete(task)
    db.commit()
