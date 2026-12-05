-- The guest list (DS-43): the people a host means to invite, kept apart from `guests`, which are people who have replied.
-- Seeing who has not replied yet is the point, so the list is the host's own: only that invitation's family can read it,
-- and every write goes through the API (service role) like the rest of the host's data.
create table public.invitees (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  phone text check (phone is null or char_length(phone) between 6 and 20),
  household text check (household is null or char_length(household) between 1 and 60)
);

create index invitees_wedding_id_idx on public.invitees (wedding_id, created_at);

alter table public.invitees enable row level security;

create policy invitees_select on public.invitees
  for select to authenticated
  using ((select private.is_family_member(wedding_id)));

revoke all on public.invitees from anon, authenticated;
grant select on public.invitees to authenticated;
