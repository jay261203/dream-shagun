from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import ValidationError
from supabase import Client

from app.db import get_supabase
from app.models.invitee import MAX_BULK_LINES, MAX_INVITEES_PER_WEDDING, BulkResult, InviteeBulk, InviteeIn, InviteeMatch, InviteeOut
from app.services.members import Member, require_member

router = APIRouter(prefix="/weddings/{wedding_id}", tags=["guest list"])

Db = Annotated[Client, Depends(get_supabase)]
Family = Annotated[Member, Depends(require_member)]

COLUMNS = "id, name, phone, household, guest_id, created_at"


def _rows(db: Client, wedding_id: str) -> list[dict]:
    return db.table("invitees").select(COLUMNS).eq("wedding_id", wedding_id).order("created_at").execute().data


def _line(text: str) -> InviteeIn | None:
    """`Name`, `Name, phone` or `Name, phone, household`, split on a comma or a tab. None when the line cannot be used."""
    parts = [p.strip() for p in text.replace("\t", ",").split(",")]
    if not parts or not parts[0]:
        return None
    parts += [""] * (3 - len(parts))
    try:
        return InviteeIn(name=parts[0], phone=parts[1] or None, household=", ".join(p for p in parts[2:] if p) or None)
    except ValidationError:
        return None


@router.get("/invitees")
def list_invitees(member: Family, db: Db) -> list[InviteeOut]:
    return [InviteeOut.from_row(r) for r in _rows(db, member.wedding_id)]


@router.post("/invitees", status_code=status.HTTP_201_CREATED)
def add_invitee(body: InviteeIn, member: Family, db: Db) -> InviteeOut:
    if len(_rows(db, member.wedding_id)) >= MAX_INVITEES_PER_WEDDING:
        raise HTTPException(422, f"A guest list can have at most {MAX_INVITEES_PER_WEDDING} people")
    values = {**body.model_dump(), "wedding_id": member.wedding_id}
    return InviteeOut.from_row(db.table("invitees").insert(values).execute().data[0])


@router.post("/invitees/bulk")
def add_many(body: InviteeBulk, member: Family, db: Db) -> BulkResult:
    lines = [line for line in body.text.splitlines() if line.strip()]
    if len(lines) > MAX_BULK_LINES:
        raise HTTPException(422, f"Paste at most {MAX_BULK_LINES} lines at a time")
    room = MAX_INVITEES_PER_WEDDING - len(_rows(db, member.wedding_id))
    if len(lines) > room:
        raise HTTPException(422, f"There is room for {max(room, 0)} more people on this list")
    added, skipped = 0, []
    for line in lines:
        person = _line(line)
        if person is None:
            skipped.append(line.strip()[:80])
            continue
        db.table("invitees").insert({**person.model_dump(), "wedding_id": member.wedding_id}).execute()
        added += 1
    return BulkResult(added=added, skipped=skipped[:20])


@router.put("/invitees/{invitee_id}")
def change_invitee(invitee_id: UUID, body: InviteeIn, member: Family, db: Db) -> InviteeOut:
    rows = db.table("invitees").update(body.model_dump()).eq("id", str(invitee_id)).eq("wedding_id", member.wedding_id).execute().data
    if not rows:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Person not found")
    return InviteeOut.from_row(rows[0])


@router.put("/invitees/{invitee_id}/match")
def match_invitee(invitee_id: UUID, body: InviteeMatch, member: Family, db: Db) -> InviteeOut:
    """Confirm which reply is this person. The reply must belong to this same invitation, and one reply can be one person."""
    if body.guest_id is not None:
        guest = db.table("guests").select("id").eq("id", body.guest_id).eq("wedding_id", member.wedding_id).execute().data
        if not guest:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Reply not found")
        taken = db.table("invitees").select("id").eq("guest_id", body.guest_id).eq("wedding_id", member.wedding_id).execute().data
        if any(str(r["id"]) != str(invitee_id) for r in taken):
            raise HTTPException(status.HTTP_409_CONFLICT, "That reply is already matched to someone else on your list")
    rows = db.table("invitees").update({"guest_id": body.guest_id}).eq("id", str(invitee_id)).eq("wedding_id", member.wedding_id).execute().data
    if not rows:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Person not found")
    return InviteeOut.from_row(rows[0])


@router.delete("/invitees/{invitee_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_invitee(invitee_id: UUID, member: Family, db: Db) -> Response:
    rows = db.table("invitees").delete().eq("id", str(invitee_id)).eq("wedding_id", member.wedding_id).execute().data
    if not rows:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Person not found")
    return Response(status_code=status.HTTP_204_NO_CONTENT)
