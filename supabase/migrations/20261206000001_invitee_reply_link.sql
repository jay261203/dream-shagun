-- A host can confirm that a reply (a `guests` row) is one of the people on the guest list. The link is explicit: names
-- are not unique, so the product never merges two people just because they share one. A reply is linked to at most one
-- person, and the link goes away (the person goes back to "awaiting") if the reply is deleted.
alter table public.invitees
  add column guest_id uuid references public.guests (id) on delete set null;

create unique index invitees_guest_id_key on public.invitees (guest_id) where guest_id is not null;
