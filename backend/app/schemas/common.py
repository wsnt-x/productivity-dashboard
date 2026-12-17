from datetime import datetime, timezone
from typing import Annotated, Any

from pydantic import BaseModel, BeforeValidator, ConfigDict, PlainSerializer
from pydantic.alias_generators import to_camel

from app.core.time import as_utc


def _assume_utc(value: Any) -> Any:
    if isinstance(value, datetime) and value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def _serialize_utc(value: datetime | None) -> str | None:
    if value is None:
        return None
    normalized = as_utc(value)
    return normalized.isoformat() if normalized else None


UtcDatetime = Annotated[
    datetime,
    BeforeValidator(_assume_utc),
    PlainSerializer(_serialize_utc, return_type=str | None, when_used="json"),
]


class ApiModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
        str_strip_whitespace=True,
        use_enum_values=True,
    )


class HealthOut(ApiModel):
    status: str
