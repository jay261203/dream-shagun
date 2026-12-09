-- R1-1 (DS-48): a reply is saved whole or not at all, a repeated send adds nothing, and only the API can call it.
begin;
select plan(15);

insert into public.weddings (id, slug, bride_name, groom_name, status) values
  ('00000000-0000-0000-0000-00000000aa01', 'save-rsvp-test', 'Meera', 'Dev', 'published'),
  ('00000000-0000-0000-0000-00000000aa02', 'save-rsvp-other', 'Riya', 'Karan', 'published');
insert into public.events (id, wedding_id, name, starts_at) values
  ('00000000-0000-0000-0000-00000000ee01', '00000000-0000-0000-0000-00000000aa01', 'Mehendi', '2027-02-13 10:00+00'),
  ('00000000-0000-0000-0000-00000000ee02', '00000000-0000-0000-0000-00000000aa01', 'Pheras', '2027-02-14 10:00+00'),
  ('00000000-0000-0000-0000-00000000ee03', '00000000-0000-0000-0000-00000000aa02', 'Other', '2027-02-14 10:00+00');

-- A short way to call it for the first wedding.
create function pg_temp.save(p_guest uuid, p_name text, p_replies jsonb, p_request uuid, p_max int default 800)
returns jsonb language sql as $$
  select public.save_rsvp('00000000-0000-0000-0000-00000000aa01', p_guest, p_name, null, p_replies, 'veg', null,
    'code-' || md5(random()::text), p_request, p_max);
$$;

create function pg_temp.guest_count() returns int language sql as $$
  select count(*)::int from public.guests where wedding_id = '00000000-0000-0000-0000-00000000aa01';
$$;

create function pg_temp.rows_of_test() returns setof public.rsvps language sql as $$
  select s.* from public.rsvps s join public.guests g on g.id = s.guest_id
  where g.wedding_id = '00000000-0000-0000-0000-00000000aa01';
$$;

set local role service_role;

select lives_ok(
  $$select pg_temp.save(null, 'Rohan', '[{"event_id":"00000000-0000-0000-0000-00000000ee01","response":"yes","party_size":3},
    {"event_id":"00000000-0000-0000-0000-00000000ee02","response":"no","party_size":0}]', '00000000-0000-0000-0000-00000000bb01')$$,
  'the service role saves a new reply');
select is((select count(*) from pg_temp.rows_of_test())::int, 2,
  'one row per event');

-- the same request again (a retry or a double tap)
select is(
  pg_temp.save(null, 'Rohan S', '[{"event_id":"00000000-0000-0000-0000-00000000ee01","response":"yes","party_size":4}]',
    '00000000-0000-0000-0000-00000000bb01') #>> '{guest,display_name}',
  'Rohan S', 'a repeat returns the same guest with the latest answers');
select is(pg_temp.guest_count(), 1, 'a repeat adds no second guest');
select is((select count(*) || '/' || max(party_size) from pg_temp.rows_of_test()), '1/4', 'the answers are replaced, not added to');

-- failure midway: the second answer breaks a rule after the guest and the first answer are written
select throws_ok(
  $$select pg_temp.save(null, 'Half', '[{"event_id":"00000000-0000-0000-0000-00000000ee01","response":"yes","party_size":1},
    {"event_id":"00000000-0000-0000-0000-00000000ee02","response":"yes","party_size":99}]', '00000000-0000-0000-0000-00000000bb02')$$,
  '23514', null, 'a bad second answer fails the whole save');
select is(pg_temp.guest_count(), 1, 'and leaves no half-saved guest');

select throws_ok(
  $$select pg_temp.save(null, 'Wrong', '[{"event_id":"00000000-0000-0000-0000-00000000ee03","response":"yes","party_size":1}]',
    '00000000-0000-0000-0000-00000000bb03')$$,
  'SG002', null, 'an event of another wedding is refused');

select throws_ok(
  $$select pg_temp.save(null, 'Late', '[{"event_id":"00000000-0000-0000-0000-00000000ee01","response":"yes","party_size":1}]',
    '00000000-0000-0000-0000-00000000bb04', 1)$$,
  'SG001', null, 'a new guest over the limit is refused');
select lives_ok(
  $$select pg_temp.save(null, 'Rohan S', '[{"event_id":"00000000-0000-0000-0000-00000000ee01","response":"yes","party_size":4}]',
    '00000000-0000-0000-0000-00000000bb01', 1)$$,
  'a repeat still works when the invitation is full');

-- changing a saved reply
select is(
  jsonb_array_length(pg_temp.save((select id from public.guests where wedding_id = '00000000-0000-0000-0000-00000000aa01' and display_name = 'Rohan S'), 'Rohan',
    '[{"event_id":"00000000-0000-0000-0000-00000000ee02","response":"maybe","party_size":2}]', null) -> 'rsvps'),
  1, 'a change replaces the answers, removing events left out');
select throws_ok(
  $$select pg_temp.save('00000000-0000-0000-0000-00000000dead', 'Nobody',
    '[{"event_id":"00000000-0000-0000-0000-00000000ee01","response":"yes","party_size":1}]', null)$$,
  'SG003', null, 'changing a guest that is not there is refused');
select is(pg_temp.guest_count(), 1, 'still one guest');

-- ---- clients cannot call it
reset role;
set local role anon;
select throws_ok(
  $$select public.save_rsvp('00000000-0000-0000-0000-00000000aa01', null, 'x', null, '[]', null, null, repeat('x', 30), null, 800)$$,
  '42501', null, 'a guest cannot call save_rsvp directly');
reset role;
set local role authenticated;
select throws_ok(
  $$select public.save_rsvp('00000000-0000-0000-0000-00000000aa01', null, 'x', null, '[]', null, null, repeat('x', 30), null, 800)$$,
  '42501', null, 'a signed-in person cannot call it directly either');

select * from finish();
rollback;
