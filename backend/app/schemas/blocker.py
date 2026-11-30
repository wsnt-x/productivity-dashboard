from typing import Literal

from pydantic import Field, model_validator

from app.schemas.common import ApiModel, UtcDatetime


class BlockedSiteCreate(ApiModel):
    domain: str = Field(min_length=1, max_length=300)


class BlockedSiteUpdate(ApiModel):
    is_active: bool


class BlockedSiteOut(ApiModel):
    id: str
    domain: str
    is_active: bool
    created_at: UtcDatetime


class BlockerStateOut(ApiModel):
    blocking: bool
    active_until: UtcDatetime | None
    source: Literal["manual", "focus"]
    block_on_focus: bool
    sites: list[str]


class BlockerActivateIn(ApiModel):
    minutes: int | None = Field(default=None, ge=1, le=480)
    until: UtcDatetime | None = None
    source: Literal["manual", "focus"] = "manual"

    @model_validator(mode="after")
    def validate_duration(self) -> "BlockerActivateIn":
        if self.minutes is None and self.until is None:
            raise ValueError("Укажите minutes или until")
        if self.minutes is not None and self.until is not None:
            raise ValueError("Укажите только один параметр: minutes или until")
        return self


class BlockerDeactivateIn(ApiModel):
    source: Literal["manual", "focus"] | None = None


class BlockerSettingsUpdate(ApiModel):
    block_on_focus: bool
