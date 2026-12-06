import re

from pydantic import BaseModel, Field, field_validator

MAX_INVITEES_PER_WEDDING = 500
MAX_BULK_LINES = 300

_PHONE = re.compile(r"^\+?[0-9][0-9 ()\-]{4,18}$")


def _blank_to_none(value: str | None) -> str | None:
    if value is None:
        return None
    value = value.strip()
    return value or None


class InviteeIn(BaseModel):
    """One person on the host's guest list. The phone number is optional; it only lets the host open a WhatsApp reminder."""

    name: str = Field(min_length=1, max_length=80)
    phone: str | None = Field(default=None, max_length=20)
    household: str | None = Field(default=None, max_length=60)

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, value: str) -> str:
        value = " ".join(value.split())
        if not value:
            raise ValueError("Name cannot be empty")
        return value

    @field_validator("phone")
    @classmethod
    def phone_shape(cls, value: str | None) -> str | None:
        value = _blank_to_none(value)
        if value is not None and not _PHONE.match(value):
            raise ValueError("Use a phone number such as 98765 43210 or +91 98765 43210")
        return value

    @field_validator("household")
    @classmethod
    def blank_is_missing(cls, value: str | None) -> str | None:
        return _blank_to_none(value)


class InviteeBulk(BaseModel):
    """Pasted lines, one person each: `Name`, `Name, phone` or `Name, phone, household`."""

    text: str = Field(min_length=1, max_length=20000)


class InviteeOut(BaseModel):
    id: str
    name: str
    phone: str | None = None
    household: str | None = None
    guest_id: str | None = None

    @classmethod
    def from_row(cls, row: dict) -> "InviteeOut":
        guest = row.get("guest_id")
        return cls(id=str(row["id"]), name=row["name"], phone=row.get("phone"), household=row.get("household"), guest_id=str(guest) if guest else None)


class InviteeMatch(BaseModel):
    """Confirm that a reply is this person (or, with null, undo it)."""

    guest_id: str | None = None


class BulkResult(BaseModel):
    added: int
    skipped: list[str]
