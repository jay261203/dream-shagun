from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from supabase import Client

from app.db import get_supabase
from app.services import photos
from app.models.wedding_changes import WeddingChanges
from app.services.members import Member, require_member

router = APIRouter(prefix="/weddings/{wedding_id}", tags=["wedding"])

Db = Annotated[Client, Depends(get_supabase)]
Family = Annotated[Member, Depends(require_member)]

COLUMNS = "id, bride_name, groom_name, wedding_date, rsvp_deadline, story, color_preset, font_pair, music_enabled, opening_enabled, opening_style, bg_effect, motion_intensity, gift_mode, sections_enabled"


@router.patch("/details")
def change_details(body: WeddingChanges, member: Family, db: Db) -> dict:
    """Change names, date, story, look, music or sections. Any member of the family may; strangers get 404."""
    changes = body.changes()
    if not changes:
        raise HTTPException(422, "Nothing to change")
    rows = db.table("weddings").update(changes).eq("id", member.wedding_id).execute().data
    if not rows:
        raise HTTPException(404, "Wedding not found")
    row = rows[0]
    return {key: row.get(key) for key in COLUMNS.split(", ")}


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def delete_wedding(member: Family, db: Db) -> Response:
    """Delete the whole invitation: its events, replies, guest list, messages, gifts and photos. Only the owner may."""
    if member.role != "owner":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only the person who made this invitation can delete it")
    try:
        folder = photos.BUCKET
        names = [f"{member.wedding_id}/{f['name']}" for f in db.storage.from_(folder).list(member.wedding_id)]
        if names:
            db.storage.from_(folder).remove(names)
    except Exception:  # noqa: BLE001 - leftover photos never block the delete
        pass
    rows = db.table("weddings").delete().eq("id", member.wedding_id).execute().data
    if not rows:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Wedding not found")
    return Response(status_code=status.HTTP_204_NO_CONTENT)
