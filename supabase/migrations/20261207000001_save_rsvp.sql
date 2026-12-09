-- R1-1 (DS-48): save a guest's reply in one transaction, and never save the same send twice.
-- Before this, the API inserted the guest and then each event's answer in separate calls, so a failure
-- midway left half a reply, and a retry created a second guest.

-- A random id the guest's browser makes for one new reply and sends again when it retries.
-- Like edit_code, only that browser knows it.
alter table public.guests add column request_id uuid;

create unique index guests_wedding_request_idx on public.guests (wedding_id, request_id) where request_id is not null;

-- p_guest_id null means a new reply; otherwise change that guest's reply (the API has already matched the
-- guest's private code). p_replies is [{"event_id", "response", "party_size"}, ...] and replaces all answers.
-- Errors the API turns into messages: SG001 too many guests, SG002 event not of this wedding, SG003 no such guest.
create or replace function public.save_rsvp(
  p_wedding_id uuid,
  p_guest_id uuid,
  p_name text,
  p_phone text,
  p_replies jsonb,
  p_food_choice text,
  p_allergies text,
  p_edit_code text,
  p_request_id uuid,
  p_max_guests int
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_guest_id uuid;
begin
  if exists (
    select 1
    from jsonb_to_recordset(p_replies) as r(event_id uuid)
    where not exists (select 1 from public.events e where e.id = r.event_id and e.wedding_id = p_wedding_id)
  ) then
    raise exception 'event is not part of this wedding' using errcode = 'SG002';
  end if;

  if p_guest_id is null then
    -- One new reply at a time per wedding, so two at once cannot both slip under the guest limit.
    perform 1 from public.weddings w where w.id = p_wedding_id for no key update;

    if not exists (select 1 from public.guests g where g.wedding_id = p_wedding_id and g.request_id = p_request_id)
       and (select count(*) from public.guests g where g.wedding_id = p_wedding_id) >= p_max_guests then
      raise exception 'guest limit reached' using errcode = 'SG001';
    end if;

    -- A repeat of the same request updates that guest (keeping the first edit code) instead of adding one.
    insert into public.guests (wedding_id, display_name, phone, source, edit_code, request_id)
    values (p_wedding_id, p_name, p_phone, 'open', p_edit_code, p_request_id)
    on conflict (wedding_id, request_id) where request_id is not null
      do update set display_name = excluded.display_name, phone = excluded.phone
    returning id into v_guest_id;
  else
    update public.guests g
    set display_name = p_name, phone = p_phone
    where g.id = p_guest_id and g.wedding_id = p_wedding_id
    returning g.id into v_guest_id;

    if v_guest_id is null then
      raise exception 'no such guest' using errcode = 'SG003';
    end if;
  end if;

  delete from public.rsvps s
  where s.guest_id = v_guest_id
    and s.event_id not in (select r.event_id from jsonb_to_recordset(p_replies) as r(event_id uuid));

  -- Food and allergies are asked once for the party, so every event row carries the same answers.
  insert into public.rsvps (guest_id, event_id, response, party_size, food_choice, allergies)
  select v_guest_id, r.event_id, r.response, r.party_size, p_food_choice, p_allergies
  from jsonb_to_recordset(p_replies) as r(event_id uuid, response text, party_size int)
  on conflict (guest_id, event_id) do update
    set response = excluded.response,
        party_size = excluded.party_size,
        food_choice = excluded.food_choice,
        allergies = excluded.allergies;

  return (
    select jsonb_build_object(
      'guest', jsonb_build_object('id', g.id, 'display_name', g.display_name, 'phone', g.phone, 'edit_code', g.edit_code),
      'rsvps', coalesce((select jsonb_agg(to_jsonb(s)) from public.rsvps s where s.guest_id = g.id), '[]'::jsonb)
    )
    from public.guests g
    where g.id = v_guest_id
  );
end;
$$;

-- Only the API (service role) may call it, after it has checked the invitation, the deadline and the limits.
revoke execute on function public.save_rsvp(uuid, uuid, text, text, jsonb, text, text, text, uuid, int)
  from public, anon, authenticated;
grant execute on function public.save_rsvp(uuid, uuid, text, text, jsonb, text, text, text, uuid, int)
  to service_role;
