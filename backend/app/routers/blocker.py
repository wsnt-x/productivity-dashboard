from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.blocker import (
    BlockerActivateIn,
    BlockerDeactivateIn,
    BlockerSettingsUpdate,
    BlockerStateOut,
    BlockedSiteCreate,
    BlockedSiteOut,
    BlockedSiteUpdate,
)
from app.services import blocker_service

router = APIRouter(prefix="/blocker", tags=["blocker"])


@router.get("/sites", response_model=list[BlockedSiteOut])
def list_sites(db: Session = Depends(get_db)) -> list[BlockedSiteOut]:
    return blocker_service.list_sites(db)


@router.post("/sites", response_model=BlockedSiteOut, status_code=status.HTTP_201_CREATED)
def create_site(
    payload: BlockedSiteCreate, db: Session = Depends(get_db)
) -> BlockedSiteOut:
    return blocker_service.create_site(db, payload)


@router.patch("/sites/{site_id}", response_model=BlockedSiteOut)
def update_site(
    site_id: str, payload: BlockedSiteUpdate, db: Session = Depends(get_db)
) -> BlockedSiteOut:
    return blocker_service.set_site_active(db, site_id, payload.is_active)


@router.delete("/sites/{site_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_site(site_id: str, db: Session = Depends(get_db)) -> None:
    blocker_service.delete_site(db, site_id)


@router.get("/state", response_model=BlockerStateOut)
def get_state(db: Session = Depends(get_db)) -> BlockerStateOut:
    return blocker_service.get_state(db)


@router.post("/activate", response_model=BlockerStateOut)
def activate(
    payload: BlockerActivateIn, db: Session = Depends(get_db)
) -> BlockerStateOut:
    return blocker_service.activate(db, payload)


@router.post("/deactivate", response_model=BlockerStateOut)
def deactivate(
    payload: BlockerDeactivateIn, db: Session = Depends(get_db)
) -> BlockerStateOut:
    return blocker_service.deactivate(db, payload.source)


@router.patch("/settings", response_model=BlockerStateOut)
def update_settings(
    payload: BlockerSettingsUpdate, db: Session = Depends(get_db)
) -> BlockerStateOut:
    return blocker_service.update_settings(db, payload)
