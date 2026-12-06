import pytest

from app.db import get_supabase
from app.main import app
from tests.fakedb import FakeDb

WEDDING_A = "11111111-1111-1111-1111-111111111111"
WEDDING_B = "22222222-2222-2222-2222-222222222222"


def auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def url(wedding: str = WEDDING_A) -> str:
    return f"/weddings/{wedding}/invitees"


@pytest.fixture
def db():
    fake = FakeDb(
        family_members=[
            {"wedding_id": WEDDING_A, "user_id": "owner-a", "role": "owner", "side": "bride"},
            {"wedding_id": WEDDING_B, "user_id": "owner-b", "role": "owner", "side": "bride"},
        ],
        invitees=[],
        guests=[
            {"id": "g-a", "wedding_id": WEDDING_A, "display_name": "Mehta"},
            {"id": "g-a2", "wedding_id": WEDDING_A, "display_name": "Mehta"},
            {"id": "g-b", "wedding_id": WEDDING_B, "display_name": "Other"},
        ],
    )
    app.dependency_overrides[get_supabase] = lambda: fake
    yield fake
    app.dependency_overrides.pop(get_supabase, None)


@pytest.fixture
def owner_a(make_token):
    return auth(make_token(sub="owner-a"))


@pytest.fixture
def owner_b(make_token):
    return auth(make_token(sub="owner-b"))


def add(client, headers, body=None, wedding=WEDDING_A):
    res = client.post(url(wedding), json=body or {"name": "Mehta family"}, headers=headers)
    assert res.status_code == 201, res.text
    return res.json()


class TestGuestList:
    def test_login_is_required(self, client, db):
        assert client.get(url()).status_code == 401
        assert client.post(url(), json={"name": "x"}).status_code == 401
        assert client.post(f"{url()}/bulk", json={"text": "x"}).status_code == 401

    def test_a_member_of_another_wedding_is_refused_everything(self, client, db, owner_a, owner_b):
        person = add(client, owner_a)
        before = [dict(r) for r in db.tables["invitees"]]
        assert client.get(url(), headers=owner_b).status_code == 404
        assert client.post(url(), json={"name": "x"}, headers=owner_b).status_code == 404
        assert client.post(f"{url()}/bulk", json={"text": "x"}, headers=owner_b).status_code == 404
        assert client.put(f"{url()}/{person['id']}", json={"name": "x"}, headers=owner_b).status_code == 404
        assert client.delete(f"{url()}/{person['id']}", headers=owner_b).status_code == 404
        assert db.tables["invitees"] == before

    def test_add_tidies_the_values_and_lists_them(self, client, db, owner_a):
        one = add(client, owner_a, {"name": "  Mehta   family ", "phone": " 98765 43210 ", "household": "  "})
        assert one["name"] == "Mehta family" and one["phone"] == "98765 43210" and one["household"] is None
        add(client, owner_a, {"name": "Reddy uncle", "household": "Reddy"})
        assert [p["name"] for p in client.get(url(), headers=owner_a).json()] == ["Mehta family", "Reddy uncle"]

    @pytest.mark.parametrize("body", [{"name": ""}, {"name": "   "}, {"name": "x" * 81}, {"name": "x", "phone": "abc"}, {"name": "x", "phone": "123"}, {"name": "x", "household": "h" * 61}])
    def test_bad_input_is_refused(self, client, db, owner_a, body):
        assert client.post(url(), json=body, headers=owner_a).status_code == 422
        assert db.tables["invitees"] == []

    def test_bulk_adds_the_good_lines_and_reports_the_rest(self, client, db, owner_a):
        text = "Mehta family, 98765 43210, Mehta\nReddy uncle\n\nJoshi aunty, not-a-number\nPatel\t+91 91234 56789"
        res = client.post(f"{url()}/bulk", json={"text": text}, headers=owner_a)
        assert res.status_code == 200 and res.json() == {"added": 3, "skipped": ["Joshi aunty, not-a-number"]}
        assert [p["name"] for p in db.tables["invitees"]] == ["Mehta family", "Reddy uncle", "Patel"]
        assert db.tables["invitees"][2]["phone"] == "+91 91234 56789"

    def test_bulk_has_a_limit(self, client, db, owner_a):
        assert client.post(f"{url()}/bulk", json={"text": "\n".join(f"p{i}" for i in range(301))}, headers=owner_a).status_code == 422
        assert db.tables["invitees"] == []

    def test_at_most_five_hundred(self, client, db, owner_a):
        db.tables["invitees"].extend({"id": f"00000000-0000-0000-0000-{i:012d}", "wedding_id": WEDDING_A, "name": f"p{i}", "phone": None, "household": None} for i in range(500))
        assert client.post(url(), json={"name": "one more"}, headers=owner_a).status_code == 422
        assert client.post(f"{url()}/bulk", json={"text": "one more"}, headers=owner_a).status_code == 422

    def test_change_and_remove(self, client, db, owner_a):
        person = add(client, owner_a)
        changed = client.put(f"{url()}/{person['id']}", json={"name": "Mehta family", "phone": "98765 43210"}, headers=owner_a)
        assert changed.status_code == 200 and changed.json()["phone"] == "98765 43210"
        assert client.delete(f"{url()}/{person['id']}", headers=owner_a).status_code == 204
        assert client.delete(f"{url()}/{person['id']}", headers=owner_a).status_code == 404
        assert db.tables["invitees"] == []


class TestConfirmedMatch:
    def test_a_reply_is_matched_to_a_person_only_when_the_host_says_so(self, client, db, owner_a):
        one, two = add(client, owner_a, {"name": "Mehta"}), add(client, owner_a, {"name": "Mehta"})  # the same name twice
        assert one["guest_id"] is None
        res = client.put(f"{url()}/{one['id']}/match", json={"guest_id": "g-a"}, headers=owner_a)
        assert res.status_code == 200 and res.json()["guest_id"] == "g-a"
        assert [p["guest_id"] for p in client.get(url(), headers=owner_a).json()] == ["g-a", None]
        # one reply cannot be two people
        assert client.put(f"{url()}/{two['id']}/match", json={"guest_id": "g-a"}, headers=owner_a).status_code == 409
        assert client.put(f"{url()}/{two['id']}/match", json={"guest_id": "g-a2"}, headers=owner_a).status_code == 200
        # and it can be undone
        assert client.put(f"{url()}/{one['id']}/match", json={"guest_id": None}, headers=owner_a).json()["guest_id"] is None

    def test_a_reply_from_another_invitation_cannot_be_matched(self, client, db, owner_a, owner_b):
        one = add(client, owner_a)
        assert client.put(f"{url()}/{one['id']}/match", json={"guest_id": "g-b"}, headers=owner_a).status_code == 404
        assert client.put(f"{url()}/{one['id']}/match", json={"guest_id": "g-a"}, headers=owner_b).status_code == 404
        assert db.tables["invitees"][0].get("guest_id") is None
