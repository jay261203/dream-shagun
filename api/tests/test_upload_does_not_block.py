"""R1-3 (DS-50): while one photo is being processed, the API still answers other requests."""

import asyncio
import time

import httpx

from app.db import get_supabase
from app.main import app
from app.services import photos
from app.services.members import Member, require_member

WEDDING = "11111111-1111-1111-1111-111111111111"


def test_health_answers_while_a_photo_is_processed(client, monkeypatch):
    def slow_shrink(_data):
        time.sleep(1.0)  # stands in for re-drawing a large picture
        return b"jpeg"

    monkeypatch.setattr(photos, "shrink", slow_shrink)
    monkeypatch.setattr(photos, "count", lambda *_: 0)
    monkeypatch.setattr(photos, "save", lambda *_: "http://example.test/p.jpg")
    app.dependency_overrides[require_member] = lambda: Member(wedding_id=WEDDING, user_id="u1", role="owner", side="bride", member_id="m1")
    app.dependency_overrides[get_supabase] = lambda: object()

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://api") as api:
            upload = asyncio.create_task(api.post(f"/weddings/{WEDDING}/photos", content=b"raw"))
            started = time.monotonic()
            await asyncio.sleep(0.2)
            health = await api.get("/health")
            waited, busy = time.monotonic() - started, not upload.done()
            return health.status_code, waited, busy, (await upload).status_code

    health, waited, still_uploading, uploaded = asyncio.run(run())
    assert health == 200 and still_uploading and waited < 0.8
    assert uploaded == 201
