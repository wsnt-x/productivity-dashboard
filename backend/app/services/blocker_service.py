import re
from datetime import timedelta

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.time import as_utc, new_id, utcnow
from app.models.blocker import BlockerState, BlockedSite
from app.schemas.blocker import (
    BlockerActivateIn,
    BlockerStateOut,
    BlockerSettingsUpdate,
    BlockedSiteCreate,
)

DOMAIN_RE = re.compile(r"^(?!-)(?:[a-z0-9-]{1,63}\.)+[a-z]{2,}$")


def normalize_domain(raw: str) -> str:
    value = raw.strip().lower()
    if "://" in value:
        value = value.split("://", 1)[1]
    value = value.split("/", 1)[0]
    value = value.split("?", 1)[0]
    value = value.split("#", 1)[0]
    value = value.split("@")[-1]
    if ":" in value:
        value = value.split(":", 1)[0]
    if value.startswith("www."):
        value = value[4:]
    value = value.rstrip(".")

    if not value or len(value) > 253 or DOMAIN_RE.match(value) is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Некорректный домен. Пример: youtube.com",
        )
    return value


def list_sites(db: Session) -> list[BlockedSite]:
    return list(db.scalars(select(BlockedSite).order_by(BlockedSite.domain.asc())))


def create_site(db: Session, payload: BlockedSiteCreate) -> BlockedSite:
    domain = normalize_domain(payload.domain)
    existing = db.scalar(select(BlockedSite).where(BlockedSite.domain == domain))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Этот домен уже есть в списке",
        )

    site = BlockedSite(id=new_id(), domain=domain)
    db.add(site)
    db.commit()
    db.refresh(site)
    return site


def get_site(db: Session, site_id: str) -> BlockedSite:
    site = db.get(BlockedSite, site_id)
    if site is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Домен не найден")
    return site


def set_site_active(db: Session, site_id: str, is_active: bool) -> BlockedSite:
    site = get_site(db, site_id)
    site.is_active = is_active
    db.commit()
    db.refresh(site)
    return site


def delete_site(db: Session, site_id: str) -> None:
    site = get_site(db, site_id)
    db.delete(site)
    db.commit()


def get_state_row(db: Session) -> BlockerState:
    row = db.get(BlockerState, 1)
    if row is None:
        row = BlockerState(id=1)
        db.add(row)
        db.commit()
        db.refresh(row)
    return row


def get_state(db: Session) -> BlockerStateOut:
    row = get_state_row(db)
    active_until = as_utc(row.active_until)
    blocking = active_until is not None and active_until > utcnow()
    sites = list(
        db.scalars(
            select(BlockedSite.domain)
            .where(BlockedSite.is_active.is_(True))
            .order_by(BlockedSite.domain.asc())
        )
    )

    return BlockerStateOut(
        blocking=blocking,
        active_until=active_until,
        source=row.source if row.source in {"manual", "focus"} else "manual",
        block_on_focus=row.block_on_focus,
        sites=sites,
    )


def activate(db: Session, payload: BlockerActivateIn) -> BlockerStateOut:
    row = get_state_row(db)
    now = utcnow()
    current_until = as_utc(row.active_until)
    current_active = current_until is not None and current_until > now

    # Focus Mode must not override a longer manual blocking session.
    if payload.source == "focus" and current_active and row.source == "manual":
        return get_state(db)

    if payload.until is not None:
        active_until = as_utc(payload.until)
    else:
        active_until = now + timedelta(minutes=payload.minutes or 0)

    row.active_until = active_until
    row.source = payload.source
    db.commit()
    return get_state(db)


def deactivate(db: Session, source: str | None) -> BlockerStateOut:
    row = get_state_row(db)
    if source == "focus" and row.source != "focus":
        return get_state(db)

    row.active_until = None
    db.commit()
    return get_state(db)


def update_settings(db: Session, payload: BlockerSettingsUpdate) -> BlockerStateOut:
    row = get_state_row(db)
    row.block_on_focus = payload.block_on_focus
    db.commit()
    return get_state(db)
