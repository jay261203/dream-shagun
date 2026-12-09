"""A small in-memory stand-in for the Supabase client: tables of dicts with the query calls the routes use."""

import uuid
from types import SimpleNamespace

from postgrest.exceptions import APIError


class Query:
    def __init__(self, rows: list[dict], table: str):
        self._rows, self._table = rows, table
        self._filters: list = []
        self._mode, self._payload = "select", None
        self._order: tuple[str, bool] | None = None
        self._limit: int | None = None

    # building the query
    def select(self, *_):
        self._mode = "select"
        return self

    def insert(self, row: dict):
        self._mode, self._payload = "insert", row
        return self

    def update(self, values: dict):
        self._mode, self._payload = "update", values
        return self

    def delete(self):
        self._mode = "delete"
        return self

    def eq(self, column, value):
        self._filters.append(lambda r: str(r.get(column)) == str(value))
        return self

    def in_(self, column, values):
        wanted = {str(v) for v in values}
        self._filters.append(lambda r: str(r.get(column)) in wanted)
        return self

    def order(self, column, desc=False):
        self._order = (column, desc)
        return self

    def limit(self, n):
        self._limit = n
        return self

    # running it
    def execute(self):
        matching = [r for r in self._rows if all(f(r) for f in self._filters)]
        if self._mode == "insert":
            row = {"id": str(uuid.uuid4()), **self._payload}
            self._rows.append(row)
            return SimpleNamespace(data=[dict(row)])
        if self._mode == "update":
            for r in matching:
                r.update(self._payload)
            return SimpleNamespace(data=[dict(r) for r in matching])
        if self._mode == "delete":
            for r in matching:
                self._rows.remove(r)
            return SimpleNamespace(data=[dict(r) for r in matching])
        out = [dict(r) for r in matching]
        if self._order:
            column, desc = self._order
            out.sort(key=lambda r: r.get(column) or 0, reverse=desc)
        return SimpleNamespace(data=out[: self._limit] if self._limit else out)


class FakeBucket:
    """Files by path. Records what was uploaded and removed."""

    def __init__(self, files: dict[str, bytes]):
        self.files = files

    def upload(self, path, data, options=None):
        self.files[path] = data

    def remove(self, paths):
        for path in paths:
            self.files.pop(path, None)

    def list(self, folder):
        return [{"name": p.split("/", 1)[1]} for p in self.files if p.startswith(folder + "/")]


class FakeDb:
    def __init__(self, **tables: list[dict]):
        self.tables = {name: list(rows) for name, rows in tables.items()}
        self.files: dict[str, bytes] = {}
        self.storage = SimpleNamespace(from_=lambda _bucket: FakeBucket(self.files))

    def table(self, name: str) -> Query:
        return Query(self.tables.setdefault(name, []), name)

    def rpc(self, name: str, params: dict):
        assert name == "save_rsvp", name
        return SimpleNamespace(execute=lambda: SimpleNamespace(data=self._save_rsvp(**params)))

    def _save_rsvp(self, p_wedding_id, p_guest_id, p_name, p_phone, p_replies, p_food_choice, p_allergies, p_edit_code, p_request_id, p_max_guests):
        """Stands in for the database function of the same name; supabase/tests checks the real one."""

        def refuse(code):
            raise APIError({"message": "refused", "code": code, "details": "", "hint": ""})

        guests, rsvps = self.tables.setdefault("guests", []), self.tables.setdefault("rsvps", [])
        events = {e["id"] for e in self.tables["events"] if e["wedding_id"] == p_wedding_id}
        if any(r["event_id"] not in events for r in p_replies):
            refuse("SG002")
        mine = [g for g in guests if g["wedding_id"] == p_wedding_id]
        if p_guest_id:
            guest = next((g for g in mine if g["id"] == p_guest_id), None) or refuse("SG003")
        else:
            guest = next((g for g in mine if p_request_id and g.get("request_id") == p_request_id), None)
            if guest is None:
                if len(mine) >= p_max_guests:
                    refuse("SG001")
                guest = {"id": str(uuid.uuid4()), "wedding_id": p_wedding_id, "source": "open", "edit_code": p_edit_code, "request_id": p_request_id}
                guests.append(guest)
        guest.update(display_name=p_name, phone=p_phone)
        wanted = {r["event_id"] for r in p_replies}
        rsvps[:] = [r for r in rsvps if r["guest_id"] != guest["id"] or r["event_id"] in wanted]
        for reply in p_replies:
            row = next((r for r in rsvps if r["guest_id"] == guest["id"] and r["event_id"] == reply["event_id"]), None)
            if row is None:
                row = {"id": str(uuid.uuid4()), "guest_id": guest["id"]}
                rsvps.append(row)
            row.update(reply, food_choice=p_food_choice, allergies=p_allergies)
        return {"guest": dict(guest), "rsvps": [dict(r) for r in rsvps if r["guest_id"] == guest["id"]]}
