import re
import secrets
from datetime import date, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from postgrest.exceptions import APIError
from supabase import Client

from app.db import get_supabase
from app.models.event import IST
from app.models.rsvp import MAX_GUESTS_PER_WEDDING, EventReply, RsvpIn, RsvpOut
from app.services.ratelimit import RateLimiter, Visitor, rsvp_limiter

# Public routes: a guest needs no login, so nothing here trusts the caller beyond the checks in this file.
router = APIRouter(prefix="/weddings/{slug}/rsvp", tags=["rsvp"])

Db = Annotated[Client, Depends(get_supabase)]

_SLUG = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
_CODE = re.compile(r"^[A-Za-z0-9_-]{24,64}$")


def get_limiter() -> RateLimiter:
    return rsvp_limiter


Limiter = Annotated[RateLimiter, Depends(get_limiter)]


def today_in_india() -> date:
    return datetime.now(IST).date()


def _published(db: Client, slug: str) -> dict:
    """The published wedding with this link name, or 404. A draft looks exactly like a link that does not exist."""
    rows = (
        db.table("weddings").select("id, rsvp_deadline").eq("slug", slug).eq("status", "published").execute().data
        if _SLUG.match(slug) and 3 <= len(slug) <= 60
        else []
    )
    if not rows:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Invitation not found")
    return rows[0]


def _open_for_replies(wedding: dict) -> None:
    deadline = wedding.get("rsvp_deadline")
    if deadline and today_in_india() > date.fromisoformat(str(deadline)):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Replies are closed. Please contact the family.")


def _throttle(visitor: str, limiter: RateLimiter, slug: str) -> None:
    if not limiter.allow(f"{visitor}|{slug}", group=slug):
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "That is a lot of replies. Please wait a few minutes and try again.")


def _out(guest: dict, rsvps: list[dict]) -> RsvpOut:
    first = rsvps[0] if rsvps else {}
    return RsvpOut(
        edit_code=guest["edit_code"],
        name=guest["display_name"],
        phone=guest.get("phone"),
        replies=[EventReply(event_id=r["event_id"], response=r["response"], party_size=r["party_size"]) for r in rsvps],
        food_choice=first.get("food_choice"),
        allergies=first.get("allergies"),
    )


def _save(db: Client, wedding_id: str, body: RsvpIn, guest_id: str | None) -> RsvpOut:
    """The guest and every event's answer are written by one database function, so all of it is saved or none."""
    params = {
        "p_wedding_id": wedding_id,
        "p_guest_id": guest_id,
        "p_name": body.name,
        "p_phone": body.phone,
        "p_replies": [{"event_id": str(r.event_id), "response": r.response, "party_size": r.party_size} for r in body.replies],
        "p_food_choice": body.food_choice,
        "p_allergies": body.allergies,
        "p_edit_code": secrets.token_urlsafe(24),  # used for a new guest only
        "p_request_id": str(body.request_id) if body.request_id and not guest_id else None,
        "p_max_guests": MAX_GUESTS_PER_WEDDING,
    }
    try:
        saved = db.rpc("save_rsvp", params).execute().data
    except APIError as error:
        if error.code == "SG001":
            raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "This invitation has reached its limit of replies. Please contact the family.") from None
        if error.code == "SG002":
            raise HTTPException(422, "One of those events is not part of this wedding") from None
        if error.code == "SG003":
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Reply not found") from None
        raise
    return _out(saved["guest"], saved["rsvps"])


@router.post("", status_code=status.HTTP_201_CREATED)
def reply(slug: str, body: RsvpIn, visitor: Visitor, db: Db, limiter: Limiter) -> RsvpOut:
    wedding = _published(db, slug)
    _open_for_replies(wedding)
    _throttle(visitor, limiter, slug)
    return _save(db, wedding["id"], body, None)


def _guest(db: Client, wedding_id: str, code: str) -> dict:
    # The code belongs to one guest of this wedding only. Anything else is "not found".
    guests = (
        db.table("guests").select("id, display_name, phone, edit_code").eq("wedding_id", wedding_id).eq("edit_code", code).execute().data
        if _CODE.match(code)
        else []
    )
    if not guests:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Reply not found")
    return guests[0]


@router.get("/{code}")
def my_reply(slug: str, code: str, db: Db) -> RsvpOut:
    """The guest's own saved reply, so the form can show it. Needs the guest's private code."""
    wedding = _published(db, slug)
    guest = _guest(db, wedding["id"], code)
    return _out(guest, db.table("rsvps").select("*").eq("guest_id", guest["id"]).execute().data)


@router.put("/{code}")
def change_reply(slug: str, code: str, body: RsvpIn, visitor: Visitor, db: Db, limiter: Limiter) -> RsvpOut:
    wedding = _published(db, slug)
    _open_for_replies(wedding)
    _throttle(visitor, limiter, slug)
    guest = _guest(db, wedding["id"], code)
    return _save(db, wedding["id"], body, guest["id"])
